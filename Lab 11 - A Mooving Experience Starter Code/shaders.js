const vertexShaderSource = `#version 300 es
in vec3 aPosition;
in vec3 aNormal;

uniform mat4 uMVP;
uniform mat4 uModel;        // model matrix alone: positions into world space
uniform mat3 uNormalMatrix; // model's 3x3: rotates normals into world space

out vec3 vNormal;
out vec3 vPosition;         // world-space surface point (p on the slides)

void main() {
  // Phong shading interpolates the normal, not the color.
  vNormal = uNormalMatrix * aNormal; // now it's in world space, to match the light direction
  vPosition = vec3(uModel * vec4(aPosition, 1.0)); // w = 1.0: a point, so translation applies
  gl_Position = uMVP * vec4(aPosition, 1.0); // the position of the vertex is in clip space
}
`;

const fragmentShaderSource = `#version 300 es
precision mediump float;

out vec4 fragColor;

uniform vec3 ul;
uniform vec3 uLa;
uniform vec3 uLd;
uniform vec3 uKa;
uniform vec3 uKd;
uniform vec3 uLs;          // specular light intensity -- see class notes
uniform vec3 uKs;          // specular reflectivity
uniform float uShininess;  // Blinn-Phong exponent (beta)
uniform vec3 uEye;         // camera position, world space

in vec3 vNormal;
in vec3 vPosition;         // this fragment's surface point, world space

void main() {
  vec3 normal = normalize(vNormal);
  vec3 l = normalize(ul);

  // Phong shading: compute ndotl for this fragment.
  float ndotl = max(dot(normal, l), 0.0);
  vec3 ambient = uLa * uKa;
  vec3 diffuse = ndotl * uLd * uKd;

  // TODO: Blinn-Phong specular term, ks * Ls * max(n . h, 0)^beta (see the class notes)
  vec3 v = normalize(uEye - vPosition);
  vec3 h = normalize(l +v);
  float ndoth = max(dot(normal, h), 0.0);
  vec3 specular = (ndotl > 0.0)
    ? uKs * uLs * pow(ndoth, uShininess)
    : vec3(0.0);

  fragColor = vec4(ambient + diffuse + specular, 1.0);
}
`;