'use strict';

const { mat3, mat4, vec3 } = glMatrix;

const canvas = document.getElementById('gl-canvas');
const gl = canvas.getContext('webgl2');

let program;

// lighting model parameters
const La = [0.28, 0.28, 0.32];  // ambient light intensity
const Ld = [1.0, 1.0, 1.0];      // diffuse light intensity
const ka = [0.43, 0.43, 0.44];   // ambient reflectivity
const kd = [0.95, 0.46, 0.26];   // diffuse reflectivity
const Ls = [1.0, 1.0, 1.0];      // specular light intensity
const ks = [0.5, 0.5, 0.5];      // specular reflectivity (gray: highlight takes the light's color)
const shininess = 128.0;         // Blinn-Phong exponent (beta): bigger = smaller, sharper highlight
const l = vec3.fromValues(-0.95, 0.95, 0.0); // direction to a distant light
vec3.normalize(l, l);

let model;
let mvp;
let normalMatrix;

let vertices; // these will be supplied by the SpotParser
let faces;

let positions = [];
let normals = []; // in Gouraud shading, this had been colors: now we need to calculate normals for each vertex
let indices = []; //

// Like its name suggests, this updates the model-view-projection matrix
function updateMVP() {
  model = mat4.create();
  mat4.rotate(model, model, Math.PI , [0, 1, 0]); // rotate the model 180° degrees about the x-axis
  mat4.scale(model, model, [1.5, 1.5, 1.5]); // scale the model 50% larger than life (um, you know what we mean)
  const view = mat4.create();
  mat4.lookAt(view, eye, at, up); // eye, at, up are adjusted by camera controls (see camera-controls.js)

  const projection = mat4.create();
  mat4.perspective(projection, Math.PI / 4, 1, 0.1, 20);  // field of view, aspect ratio, near plane, far plane

  mvp = mat4.create();
  mat4.multiply(mvp, view, model); // mvp = view * model
  mat4.multiply(mvp, projection, mvp); // mvp = projection * view * model

  // Normals must be rotated along with spot so they're in world space to match light direction l.
  // We use only the upper-left 3x3 of model: we don't need to translate them
  // There would be a problem if we had non-uniform scaling, but who wants to stretch ol' spot?
  normalMatrix = mat3.create();
  mat3.fromMat4(normalMatrix, model);
}

function buildAttributeArrays() {

  for (const vert of vertices) {
    positions.push(...vert.coordinates); // positions now contain the vertex coordinates
    normals.push(...vert.vertexNormal);  //
  }
}

function init() {
  program = createProgram(vertexShaderSource, fragmentShaderSource);
  gl.useProgram(program);

  setUpCameraControls();
  // set up buffers and attributes for vertex positions and normals, and the index buffer for the faces
  bindVertexAttribute(gl.ARRAY_BUFFER, 'aPosition', positions, 3);    // arguments: bufferType, attribName, data, size
  bindVertexAttribute(gl.ARRAY_BUFFER, 'aNormal', normals, 3);       // vertex shader has aNormal
  bindIndexBuffer(indices);

  // set up lighting parameters for the shader
  gl.uniformMatrix4fv(gl.getUniformLocation(program, 'uMVP'), false, mvp);
  gl.uniform3fv(gl.getUniformLocation(program, 'uLa'), La); // ambient light intensity
  gl.uniform3fv(gl.getUniformLocation(program, 'uLd'), Ld);    // diffuse light intensity
  gl.uniform3fv(gl.getUniformLocation(program, 'uKa'), ka); // ambient reflectivity
  gl.uniform3fv(gl.getUniformLocation(program, 'uKd'), kd); // diffuse reflectivity
  gl.uniform3fv(gl.getUniformLocation(program, 'ul'), l);   // direction to a distant light
  gl.uniform3fv(gl.getUniformLocation(program, 'uLs'), Ls); // specular light intensity
  gl.uniform3fv(gl.getUniformLocation(program, 'uKs'), ks); // specular reflectivity
  gl.uniform1f(gl.getUniformLocation(program, 'uShininess'), shininess); // Blinn-Phong exponent

  gl.enable(gl.DEPTH_TEST); // so objects in front obscure objects behind them
  gl.viewport(0, 0, canvas.width, canvas.height); // draw over the entire canvas
  gl.clearColor(0.09, 0.09, 0.09, 1); // background color is almost black
}

function render() {
  updateMVP();  // in case we've moved the camera since the last render
  gl.uniformMatrix3fv(gl.getUniformLocation(program, 'uNormalMatrix'), false, normalMatrix); // keep in sync with uMVP
  gl.uniformMatrix4fv(gl.getUniformLocation(program, 'uMVP'), false, mvp);
  gl.uniformMatrix4fv(gl.getUniformLocation(program, 'uModel'), false, model); // model alone, for world-space positions
  gl.uniform3fv(gl.getUniformLocation(program, 'uEye'), eye); // camera position (world space), changes as you move
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0); // finally, draw the triangles!
}

// A helper function to avoid having to repeat ourselves: creates the buffer, binds it, fills it, and 
// sets up the vertex attribute pointer
function bindVertexAttribute(bufferType, attribName, data, componentsPerValue) {
  const buffer = gl.createBuffer();
  gl.bindBuffer(bufferType, buffer); // binds the GPU buffer to the bufferType (ARRAY_BUFFER or ELEMENT_ARRAY_BUFFER)
  gl.bufferData(bufferType, new Float32Array(data), gl.STATIC_DRAW);

  const location = gl.getAttribLocation(program, attribName);
  gl.enableVertexAttribArray(location);
  gl.vertexAttribPointer(location, componentsPerValue, gl.FLOAT, false, componentsPerValue * 4, 0); // location, componentsPerValue, type, normalized, stride, offset
}

// The index buffer doesn't involve attributes directly. It tells the GPU which vertices to use to feed in as attributes to the shader.
// Since it's not an attribute, we don't need to set up a vertexAttribPointer for it. We just create the buffer, bind it, and fill it with data.
function bindIndexBuffer(data) {
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffer); // binds the GPU buffer to the bufferType (ARRAY_BUFFER or ELEMENT_ARRAY_BUFFER)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(data), gl.STATIC_DRAW);
}

async function initializeSpot() {
  const spotty = new SpotParser('spot/spot_triangulated.obj');
  await spotty.fetchSpotData();
  vertices = spotty.vertices;
  faces = spotty.faces;
  indices = spotty.indices;
}

async function startMeUp() {
  await initializeSpot(); // can't do anything until spot is initialized
  updateMVP();
  buildAttributeArrays();
  init();
  render();

}

startMeUp();
