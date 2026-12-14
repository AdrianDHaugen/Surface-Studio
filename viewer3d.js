import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

const canvas = document.querySelector("#viewer3d");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(canvas.width, canvas.height, false);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf1f4f2);
const ambientLight = new THREE.AmbientLight(0xffffff, 2.5);
scene.add(ambientLight);

const keyLight = new THREE.DirectionalLight(0xffffff, 2);
keyLight.position.set(-800, 1200, 600);
scene.add(keyLight);

const camera = new THREE.PerspectiveCamera(
  40,
  canvas.width / canvas.height,
  1,
  10000,
);
camera.position.set(1200, 900, 1600);
camera.lookAt(0, 0, 0);

const geometry = new THREE.BoxGeometry(1, 1, 1);
const material = new THREE.MeshNormalMaterial();
const countertop = new THREE.Mesh(geometry, material);
const tileMaterial = new THREE.MeshStandardMaterial({
  roughness: 0.8,
  metalness: 0,
});
scene.add(countertop);

const topSection = new THREE.Mesh(geometry, material);
topSection.visible = false;
scene.add(topSection);

const controls = new OrbitControls(camera, renderer.domElement);
function renderViewer() {
  renderer.render(scene, camera);
}

const openingOutline = new THREE.LineLoop(
  new THREE.BufferGeometry(),
  new THREE.LineBasicMaterial({ color: 0x24332e }),
);
scene.add(openingOutline);
scene.add(openingOutline);

const tapPoints = [];

for (let i = 0; i < 48; i++) {
  const angle = (i / 48) * 2 * Math.PI;
  tapPoints.push(new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle)));
}

const tapOutline = new THREE.LineLoop(
  new THREE.BufferGeometry().setFromPoints(tapPoints),
  openingOutline.material,
);

tapOutline.visible = false;
scene.add(tapOutline);

export function setTileImage(image) {
  tileMaterial.map?.dispose();

  const texture = new THREE.Texture(image);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  tileMaterial.map = texture;
  tileMaterial.needsUpdate = true;

  topSection.material = tileMaterial;
  countertop.material = tileMaterial;

  renderViewer();
}

function createSlabGeometry(
  widthMm,
  depthMm,
  baseHeight,
  tapX,
  tapZ,
  tapRadius,
  opening = null,
) {
  const shape = new THREE.Shape();
  const halfWidth = widthMm / 2;
  const halfDepth = depthMm / 2;

  shape.moveTo(-halfWidth, -halfDepth);
  shape.lineTo(-halfWidth, halfDepth);
  shape.lineTo(halfWidth, halfDepth);
  shape.lineTo(halfWidth, -halfDepth);
  shape.closePath();

  const tapHole = new THREE.Path();
  tapHole.absarc(tapX, -tapZ, tapRadius, 0, Math.PI * 2, false);
  shape.holes.push(tapHole);

  if (opening) {
    const left = opening.leftX;
    const right = left + opening.width;
    const front = -opening.frontZ;
    const back = front + opening.depth;

    const basinHole = new THREE.Path();
    basinHole.moveTo(left, front);
    basinHole.lineTo(right, front);
    basinHole.lineTo(right, back);
    basinHole.lineTo(left, back);
    basinHole.closePath();

    shape.holes.push(basinHole);
  }

  const baseGeometry = new THREE.ExtrudeGeometry(shape, {
    depth: baseHeight,
    bevelEnabled: false,
    curveSegments: 32,
  });

  baseGeometry.rotateX(-Math.PI / 2);
  baseGeometry.translate(0, -baseHeight / 2, 0);

  const positions = baseGeometry.getAttribute("position");
  const normals = baseGeometry.getAttribute("normal");
  const uv = baseGeometry.getAttribute("uv");
  const imageSpanMm = Math.max(widthMm, depthMm);

  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);

    const nx = normals.getX(i);
    const ny = normals.getY(i);
    const nz = normals.getZ(i);

    let horizontal;
    let vertical;

    if (Math.abs(ny) > 0.9) {
      horizontal = x;
      vertical = -z;
    } else if (Math.abs(nz) >= Math.abs(nx)) {
      horizontal = x * Math.sign(nz);
      vertical = y;
    } else {
      horizontal = -z * Math.sign(nx);
      vertical = y;
    }

    uv.setXY(i, 0.5 + horizontal / imageSpanMm, 0.5 + vertical / imageSpanMm);
  }

  return baseGeometry;
}

export function updateCountertopSize(
  widthMm,
  heightMm,
  depthMm,
  offsetFromLeft,
  offsetFromFront,
  openingWidthMm,
  openingDepthMm,
  basinDepthMm,
  tapHoleFromLeft,
  tapHoleFromFront,
  tapHoleDiameter,
  radiusMm,
  tapHoleFits,
  distanceToOpening,
) {
  countertop.visible = widthMm > 0 && heightMm > 0 && depthMm > 0;
  topSection.visible = false;
  countertop.position.y = 0;

  if (countertop.visible) {
    countertop.scale.set(widthMm, heightMm, depthMm);
  }
  openingOutline.visible =
    countertop.visible &&
    openingWidthMm > 0 &&
    openingDepthMm > 0 &&
    offsetFromLeft > 0 &&
    offsetFromLeft + openingWidthMm < widthMm &&
    offsetFromFront > 0 &&
    offsetFromFront + openingDepthMm < depthMm;

  if (!openingOutline.visible) {
    renderViewer();
    return;
  }

  const openingLeftX = -widthMm / 2 + offsetFromLeft;
  const surfaceY = heightMm / 2;
  const basinBottomY = surfaceY - basinDepthMm;
  const basinHeight = heightMm - basinDepthMm;
  const tapCenterX = -widthMm / 2 + tapHoleFromLeft;
  const tapCenterZ = depthMm / 2 - tapHoleFromFront;
  const tapRadius = tapHoleDiameter / 2;
  const openingFrontZ = depthMm / 2 - offsetFromFront;
  const openingRightX = openingLeftX + openingWidthMm;

  const tapHoleIsValid =
    radiusMm > 0 && tapHoleFits && distanceToOpening > radiusMm;

  if (basinHeight > 0 && basinDepthMm > 0) {
    countertop.scale.set(widthMm, basinHeight, depthMm);
    countertop.position.y = basinBottomY - basinHeight / 2;

    topSection.geometry = createSlabGeometry(
      widthMm,
      depthMm,
      basinDepthMm,
      tapCenterX,
      tapCenterZ,
      tapHoleIsValid ? tapRadius : 0,
      {
        leftX: openingLeftX,
        frontZ: openingFrontZ,
        width: openingWidthMm,
        depth: openingDepthMm,
      },
    );

    topSection.position.y = surfaceY - basinDepthMm / 2;
    topSection.visible = true;
  }

  const frontLeft = new THREE.Vector3(openingLeftX, surfaceY, openingFrontZ);
  const frontRight = new THREE.Vector3(openingRightX, surfaceY, openingFrontZ);
  const backLeft = new THREE.Vector3(
    openingLeftX,
    surfaceY,
    openingFrontZ - openingDepthMm,
  );
  const backRight = new THREE.Vector3(
    openingRightX,
    surfaceY,
    openingFrontZ - openingDepthMm,
  );
  const openingCorners = [frontLeft, frontRight, backRight, backLeft];
  openingOutline.geometry.setFromPoints(openingCorners);
  openingOutline.geometry.computeBoundingSphere();
  openingOutline.position.y = 0.5;

  tapOutline.position.set(tapCenterX, surfaceY + 0.5, tapCenterZ);
  tapOutline.scale.set(tapRadius, 1, tapRadius);
  tapOutline.visible = tapHoleIsValid;

  if (basinHeight > 0 && basinDepthMm > 0) {
    countertop.geometry = createSlabGeometry(
      widthMm,
      depthMm,
      basinHeight,
      tapCenterX,
      tapCenterZ,
      tapHoleIsValid ? tapRadius : 0,
    );
    countertop.scale.set(1, 1, 1);
  }

  renderViewer();
}

controls.addEventListener("change", renderViewer);
renderViewer();
