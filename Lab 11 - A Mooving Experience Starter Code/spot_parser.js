/**
 * This file contains code for parsing spot (and other .obj files)
 */

// Every vertex has a position (coordinates) and a vertex normal.
class Vertex {
    coordinates;
    vertexNormal;

    constructor(coordinates = [0, 0, 0], vertexNormal = [0, 0, 0]) {
        this.coordinates = coordinates;
        this.vertexNormal = vertexNormal;
    }
}
// Every Face has a normal and vertices. We use indices into the vertex array
class Face {
    normal;
    vertexIndices;

    constructor(normal = [0, 0, 0], vertexIndices = []) {
        this.normal = normal;
        this.vertexIndices = vertexIndices;
    }
}

// SpotParser is a class that parses a .obj file and extracts the vertices, faces and normals. 
class SpotParser {

    filename;
    mesh;
    vertices = [];
    faces = [];

    normals = [];
    indices = [];
    brightnesses = [];
    lightDirection;
    defaultColor = [0.85, 0.80, 0.90]; // feel free to tweak this

    constructor(filename) {
        this.filename = filename;
    }

    // fetch the .obj file and extract the mesh data from it
    async fetchSpotData() {
        try {
            let response = await fetch(this.filename);
            let parseableLines = await response.text();
            this.extractMeshData(parseableLines.split('\n'));

        } catch (exception) {
            console.log(exception);
        }
    }
    // grunge work to extract the mesh data. 
    extractMeshData(parseableLines) {
        let numVertices = 0;
        let numNormals = 0;
        let numFaces = 0;

        for (let line of parseableLines) {
            let linePieces = line.split(' ');
            switch (linePieces[0]) { // 'v' or 'f'
                case 'v':
                    this.handleVertexLine(linePieces);
                    numVertices++;
                    break;
                case 'f':
                    numFaces++;
                    this.handleFaceLine(linePieces);
                    break;
                default:    // these lines start with vt most likely
                    break;
            }
        }
        // now that we've processed all 6 faces, normalize each of the vertexNormalSums to get the final vertex normals
        for (const vert of this.vertices) {
            vec3.normalize(vert.vertexNormal, vert.vertexNormal);
        }
    }


    handleVertexLine(linePieces) {
        // OK, parsing a vertex, e.g., v 0.348799 -0.334989 -0.0832331 so let's push one with norm [0,0,0] to vertices
        let vert = new Vertex([Number(linePieces[1]), Number(linePieces[2]), Number(linePieces[3])], [0, 0, 0]);
        this.vertices.push(vert);
    }


    handleFaceLine(linePieces) {
        // sample line: f 739/1 735/2 736/3 // vertex indices aIndex, bIndex, cIndex = 739, 735, 736
        let vertAIndex = Number(linePieces[1].split('/')[0]) - 1; // subtracting 1 because .obj file numbering starts at 1
        let vertBIndex = Number(linePieces[2].split('/')[0]) - 1;
        let vertCIndex = Number(linePieces[3].split('/')[0]) - 1;
        this.indices.push(vertAIndex, vertBIndex, vertCIndex); // e.g., 738, 734, 735
        // now get the coordinates of the vertices:
        let vertA = this.vertices[vertAIndex].coordinates; // e.g., [0.348799, -0.334989, -0.0832331]
        let vertB = this.vertices[vertBIndex].coordinates;
        let vertC = this.vertices[vertCIndex].coordinates;
        // compute the face normal:
        let faceNormal = this.calculateFaceNormal(vertB, vertA, vertC); // vec3
    
        for (const idx of [vertAIndex, vertBIndex, vertCIndex]) {
    vec3.add(this.vertices[idx].vertexNormal, this.vertices[idx].vertexNormal, faceNormal);
}

        this.faces.push(new Face(faceNormal, [vertAIndex, vertBIndex, vertCIndex]));
    }

    // Given 3 vertices, calculate and return the face normal
    // TODO:implement this correctly
    calculateFaceNormal(vertex1, vertex0, vertex2) {
        const edge1 = vec3.subtract(vec3.create(), vertex1, vertex0);
        const edge2 = vec3.subtract(vec3.create(), vertex2, vertex0);
        const normal = vec3.cross(vec3.create(), edge1, edge2);
        return vec3.normalize(normal, normal);
    }
}


