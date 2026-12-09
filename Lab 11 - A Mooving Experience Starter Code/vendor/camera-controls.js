// This file contains the camera controls. It appars here so that main.js lets you concentrate on the rendering and lighting, and not on material that we've previously explored in depth and hopefully mastered.

// camera parameters
let eye = [3, 2.2, 4];
let at = [0, 0, 0];
let up = [0, 1, 0];
let deltaEye = 0.5;

// camera space vectors
let n = vec3.create();
let u = vec3.create();
let v = vec3.create();

// truck's either to the left or right, depending on direction (-1 for left, +1 for right)
function truck(direction) {
  recalculateNUV();

  let delta = vec3.create();
  vec3.scale(delta, u, direction * deltaEye); // △ = ±du (scalar multiplication)
  vec3.add(eye, eye, delta); // eye = eye + △
  vec3.add(at, at, delta);    // at = at + △
}

// same idea as truck(), but on the v axis
function pedestal(direction) {
  recalculateNUV();

  let delta = vec3.create();
  vec3.scale(delta, v, direction * deltaEye); // △ = ±dv (scalar multiplication)
  vec3.add(eye, eye, delta); // eye = eye + △
  vec3.add(at, at, delta);    // at = at + △

}

function orbit(direction) {
  const orbitStep = Math.PI / 36; // 5 degrees per click
  // Positive direction orbits clockwise when viewed from above.
  vec3.rotateY(eye, eye, at, -direction * orbitStep);
}


function recalculateNUV() {
  vec3.subtract(n, eye, at); // n = eye - at
  vec3.normalize(n, n);
  vec3.cross(u, up, n); // u = up x n
  vec3.normalize(u, u);
  vec3.cross(v, n, u); // v = n x u  
  vec3.normalize(v, v);
}

function setUpCameraControls() {
  document.getElementById('truck-left').addEventListener('click', () => {
    truck(-1);

    render();
  });
  document.getElementById('truck-right').addEventListener('click', () => {
    truck(1);
    render();
  });
  document.getElementById('pedestal-up').addEventListener('click', () => {
    pedestal(1);
    render();
  });
  document.getElementById('pedestal-down').addEventListener('click', () => {
    pedestal(-1);
    render();
  });
  document.getElementById('orbit-cw').addEventListener('click', () => {
    orbit(1);
    render();
  });
  document.getElementById('orbit-ccw').addEventListener('click', () => {
    orbit(-1);
    render();
  });
  document.getElementById('reset').addEventListener('click', () => {
    eye = [3, 2.2, 4];
    at = [0, 0, 0];
    up = [0, 1, 0];
    render();
  });
}