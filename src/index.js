
import './styles.css'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import gsap from 'gsap'

// ===== Configuration =====
const sizes = {
  width: window.innerWidth,
  height: window.innerHeight
}

// ===== Scene Setup =====
const scene = new THREE.Scene()
let isAdvanced = false

// Sky and fog (black for basic mode)
const fogColor = 0x000000
scene.background = new THREE.Color(fogColor)
scene.fog = new THREE.Fog(fogColor, 8, 35)

// ===== Lighting =====
const ambientLight = new THREE.AmbientLight(0xFFFFFF, 0)
scene.add(ambientLight)

const sunLight = new THREE.DirectionalLight(0xFFF8E1, 0)
sunLight.position.set(10, 12, 8)
scene.add(sunLight)

// ===== Camera =====
const camera = new THREE.PerspectiveCamera(
  75,
  sizes.width / sizes.height,
  0.1,
  100
)
camera.position.set(3, 2, 4)
scene.add(camera)

// ===== Materials =====
const wallMaterial = new THREE.MeshBasicMaterial({ color: 0xFFE4C4 })     // Bisque
const roofMaterial = new THREE.MeshBasicMaterial({ color: 0xB22222 })     // Firebrick
const doorMaterial = new THREE.MeshBasicMaterial({ color: 0xD2691E })     // Chocolate
const windowMaterial = new THREE.MeshBasicMaterial({ color: 0xB0E0E6 })   // Powder Blue

// ===== House Group =====
const house = new THREE.Group()
house.position.set(-0.625, 0, 0.1125) // Center the house group
scene.add(house)

// ===== Ground Setup =====
const createGrassTexture = () => {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const context = canvas.getContext('2d')
  context.fillStyle = '#4A8A3F'
  context.fillRect(0, 0, 512, 512)
  for (let blade = 0; blade < 5000; blade++) {
    const colorVariation = Math.random() * 50 - 25
    context.fillStyle = `rgb(${74 + colorVariation},${138 + colorVariation},${63 + colorVariation})`
    context.fillRect(Math.random() * 512, Math.random() * 512, 2, 2)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(20, 20)
  return texture
}

const preloadedGrassTexture = createGrassTexture()
const grassMaterial = new THREE.MeshStandardMaterial({
  map: preloadedGrassTexture,
  roughness: 1.0
})
const blackMaterial = new THREE.MeshStandardMaterial({
  color: 0x000000,
  roughness: 1.0
})

// ===== Preload Advanced Textures =====
const createCanvasTexture = (canvasSize, drawFunction) => {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = canvasSize
  const context = canvas.getContext('2d')
  drawFunction(context)
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  return texture
}

const preloadedBrickTexture = createCanvasTexture(512, context => {
  const brickWidth = 128, brickHeight = 64, mortarSize = 4
  context.fillStyle = '#D4A574'
  context.fillRect(0, 0, 512, 512)
  context.fillStyle = '#B8956A'
  for (let yPos = 0; yPos < 512; yPos += brickHeight) {
    for (let xPos = 0; xPos < 512; xPos += brickWidth) {
      const rowOffset = (yPos / brickHeight) % 2 === 0 ? 0 : brickWidth / 2
      context.fillRect(xPos + rowOffset, yPos, brickWidth - mortarSize, brickHeight - mortarSize)
    }
  }
})

const preloadedRoofTexture = createCanvasTexture(512, context => {
  context.fillStyle = '#64220cff'
  context.fillRect(0, 0, 512, 512)
  context.strokeStyle = '#5A0A0A'
  context.lineWidth = 2
  for (let yPos = 0; yPos < 512; yPos += 32) {
    context.beginPath()
    context.moveTo(0, yPos)
    context.lineTo(512, yPos)
    context.stroke()
  }
})

const preloadedWoodTexture = (() => {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 512
  const context = canvas.getContext('2d')
  const woodGradient = context.createLinearGradient(0, 0, 256, 0)
  woodGradient.addColorStop(0, '#4A2511')
  woodGradient.addColorStop(0.5, '#5C3317')
  woodGradient.addColorStop(1, '#4A2511')
  context.fillStyle = woodGradient
  context.fillRect(0, 0, 256, 512)
  context.strokeStyle = '#3E2010'
  context.lineWidth = 3
  context.strokeRect(20, 30, 216, 220)
  context.strokeRect(20, 270, 216, 220)
  return new THREE.CanvasTexture(canvas)
})()

// Preload all advanced materials
const advancedMaterials = {
  wall: new THREE.MeshStandardMaterial({ map: preloadedBrickTexture, roughness: 0.9 }),
  roof: new THREE.MeshStandardMaterial({ map: preloadedRoofTexture, roughness: 0.8 }),
  door: new THREE.MeshStandardMaterial({ map: preloadedWoodTexture, roughness: 0.6 }),
  doorFrame: new THREE.MeshStandardMaterial({ color: 0x3E2723, roughness: 0.8 }),
  window: new THREE.MeshPhysicalMaterial({ 
    color: 0x88CCEE, 
    metalness: 0, 
    roughness: 0.02, 
    transmission: 0.11, 
    ior: 1, 
    thickness: 11, 
    clearcoat: 1 
  }),
  windowFrame: new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.8 }),
  chimney: new THREE.MeshStandardMaterial({ color: 0x8B4513, roughness: 0.95 }),
  foundation: new THREE.MeshStandardMaterial({ color: 0x5A5A5A, roughness: 0.95 }),
  trim: new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.7 }),
  bush: new THREE.MeshStandardMaterial({ color: 0x2D5A2D, roughness: 1.0 }),
  doorKnob: new THREE.MeshStandardMaterial({ color: 0xFFD700, roughness: 0.2, metalness: 0.9 })
}

// Preload all geometries
const geometries = {
  mainWall: new THREE.BoxGeometry(1, 1, 1.5),
  sideWall: new THREE.BoxGeometry(1.5, 1, 1.05),
  mainRoof: new THREE.CylinderGeometry(0.6, 0.6, 1.5, 3),
  sideRoof: new THREE.CylinderGeometry(0.6, 0.6, 2, 3),
  door: new THREE.PlaneGeometry(0.5, 0.8),
  window: new THREE.PlaneGeometry(0.7, 0.5),
  // Advanced geometries
  doorFrame: new THREE.BoxGeometry(0.56, 0.86, 0.05),
  doorAdvanced: new THREE.BoxGeometry(0.5, 0.8, 0.05),
  doorKnob: new THREE.SphereGeometry(0.03, 16, 16),
  windowFrameH: new THREE.BoxGeometry(0.76, 0.04, 0.04),
  windowFrameV: new THREE.BoxGeometry(0.04, 0.56, 0.04),
  windowMuntinH: new THREE.BoxGeometry(0.73, 0.015, 0.02),
  windowMuntinV: new THREE.BoxGeometry(0.015, 0.49, 0.02),
  windowAdvanced: new THREE.PlaneGeometry(0.73, 0.49),
  foundationMain: new THREE.BoxGeometry(1.1, 0.15, 1.6),
  foundationSide: new THREE.BoxGeometry(1.6, 0.15, 1.15),
  trimMain: new THREE.BoxGeometry(1.05, 0.05, 1.55),
  trimSide: new THREE.BoxGeometry(1.55, 0.05, 1.1),
  chimneyBody: new THREE.BoxGeometry(0.25, 0.7, 0.25),
  chimneyTop: new THREE.BoxGeometry(0.3, 0.05, 0.3),
  bushLeft: new THREE.SphereGeometry(0.15, 16, 16),
  bushRight: new THREE.SphereGeometry(0.18, 16, 16)
}

// Ground mesh with terrain
const groundGeometry = new THREE.PlaneGeometry(90, 90, 250, 250)
const positionAttribute = groundGeometry.attributes.position
for (let i = 0; i < positionAttribute.count; i++) {
  const x = positionAttribute.getX(i)
  const y = positionAttribute.getY(i)
  const dist = Math.sqrt(x * x + y * y)
  const height = Math.sin(dist * 0.1) * 0.05 + (Math.random() - 0.5) * 0.15
  positionAttribute.setZ(i, positionAttribute.getZ(i) + height)
}
positionAttribute.needsUpdate = true
groundGeometry.computeVertexNormals()

const ground = new THREE.Mesh(
  groundGeometry,
  blackMaterial
)
ground.rotation.x = -Math.PI / 2
ground.position.y = -0.65
ground.receiveShadow = true
scene.add(ground)

// ===== Advanced House Functions =====
const createAdvancedHouse = () => {
  // Clear current house (don't dispose geometries/materials, they're reused)
  house.clear()

  // Add additional lights (scene background/fog already transitioned smoothly)
  if (!window.skyLight) {
    window.skyLight = new THREE.HemisphereLight(0xB4D4E8, 0x4A6B3C, 0.5)
    scene.add(window.skyLight)
  }

  if (!window.advancedSunLight) {
    window.advancedSunLight = new THREE.DirectionalLight(0xFFF8E1, 0)
    window.advancedSunLight.position.set(10, 12, 8)
    window.advancedSunLight.castShadow = true
    window.advancedSunLight.shadow.mapSize.width = 2048
    window.advancedSunLight.shadow.mapSize.height = 2048
    Object.assign(window.advancedSunLight.shadow.camera, { 
      top: 10, right: 10, bottom: -10, left: -10, near: 0.1, far: 40 
    })
    scene.add(window.advancedSunLight)
  }
  gsap.to(window.advancedSunLight, { intensity: 0.2, duration: 1, ease: 'power2.inOut' })

  if (!window.fillLight) {
    window.fillLight = new THREE.DirectionalLight(0xB0C4DE, 0.3)
    window.fillLight.position.set(-5, 5, -5)
    scene.add(window.fillLight)
  }

  // Optimized mesh creation using preloaded resources
  const addMesh = (geometry, material, position, rotation, enableShadow = true) => {
    const mesh = new THREE.Mesh(geometry, material)
    if (position) mesh.position.set(...position)
    if (rotation) mesh.rotation.set(...rotation)
    if (enableShadow) { 
      mesh.castShadow = true
      mesh.receiveShadow = true 
    }
    house.add(mesh)
    return mesh
  }

  const roofHeight = 0.8

  // Build advanced house using preloaded geometries and materials
  addMesh(geometries.mainWall, advancedMaterials.wall)
  addMesh(geometries.sideWall, advancedMaterials.wall, [1.25, 0, -0.225])
  addMesh(geometries.mainRoof, advancedMaterials.roof, [0, roofHeight, 0], [-Math.PI / 2, 0, 0])
  addMesh(geometries.sideRoof, advancedMaterials.roof, [1, roofHeight, -0.225], [-Math.PI / 2, 0, -Math.PI / 2])
  addMesh(geometries.doorFrame, advancedMaterials.doorFrame, [0, -0.1, 0.76])
  addMesh(geometries.doorAdvanced, advancedMaterials.door, [0, -0.1, 0.78])
  addMesh(geometries.doorKnob, advancedMaterials.doorKnob, [0.18, -0.1, 0.81])
  addMesh(geometries.windowFrameH, advancedMaterials.windowFrame, [1.25, 0.36, 0.31])
  addMesh(geometries.windowFrameH, advancedMaterials.windowFrame, [1.25, -0.16, 0.31])
  addMesh(geometries.windowFrameV, advancedMaterials.windowFrame, [1.63, 0.1, 0.31])
  addMesh(geometries.windowFrameV, advancedMaterials.windowFrame, [0.87, 0.1, 0.31])
  addMesh(geometries.windowMuntinV, advancedMaterials.windowFrame, [1.25, 0.1, 0.31])
  addMesh(geometries.windowMuntinH, advancedMaterials.windowFrame, [1.25, 0.1, 0.31])
  addMesh(geometries.windowAdvanced, advancedMaterials.window, [1.25, 0.1, 0.31], null, false)
  addMesh(geometries.foundationMain, advancedMaterials.foundation, [0, -0.575, 0])
  addMesh(geometries.foundationSide, advancedMaterials.foundation, [1.25, -0.575, -0.225])
  addMesh(geometries.trimMain, advancedMaterials.trim, [0, 0.52, 0])
  addMesh(geometries.trimSide, advancedMaterials.trim, [1.25, 0.52, -0.225])
  addMesh(geometries.chimneyBody, advancedMaterials.chimney, [-0.3, 0.85, -0.3])
  addMesh(geometries.chimneyTop, advancedMaterials.chimney, [-0.3, 1.22, -0.3])

  const leftBush = addMesh(geometries.bushLeft, advancedMaterials.bush, [-0.4, -0.55, 0.85])
  leftBush.scale.set(1, 0.8, 1)
  const rightBush = addMesh(geometries.bushRight, advancedMaterials.bush, [0.4, -0.55, 0.85])
  rightBush.scale.set(1, 0.75, 1)

  // Renderer updates
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.1
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
}

// ===== Toggle Button =====
const toggleButton = document.createElement('button')
toggleButton.innerHTML = `
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="12" r="3"></circle>
    <path d="M12 1v6m0 6v6m5.2-13.2l-4.2 4.2m0 6l4.2 4.2M23 12h-6m-6 0H5m13.2 5.2l-4.2-4.2m0-6l4.2-4.2"></path>
  </svg>
`
toggleButton.style.cssText = `
  position: fixed;
  bottom: 30px;
  right: 30px;
  z-index: 1000;
  width: 56px;
  height: 56px;
  background: #000000;
  color: white;
  border: none;
  border-radius: 50%;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
`
toggleButton.onmouseenter = () => {
  toggleButton.style.transform = 'scale(1.1) rotate(90deg)'
  toggleButton.style.boxShadow = '0 6px 16px rgba(0, 0, 0, 0.5)'
}
toggleButton.onmouseleave = () => {
  toggleButton.style.transform = 'scale(1) rotate(0deg)'
  toggleButton.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.4)'
}

let isAnimating = false
toggleButton.onclick = () => {
  if (isAnimating) return
  isAnimating = true
  toggleButton.disabled = true
  toggleButton.style.opacity = '0.6'

  isAdvanced = !isAdvanced

  const performTransition = (onTransformComplete) => {
    const timeline = gsap.timeline({
      onComplete: () => {
        isAnimating = false
        toggleButton.disabled = false
        toggleButton.style.opacity = '1'
      }
    })

    if (isAdvanced) {
      // Transition to advanced mode with environment changes
      const fogColor = scene.fog.color
      const skyColorTarget = new THREE.Color(0xD4E4F0)
      const grassColorTarget = new THREE.Color(0x4A8A3F)

      timeline
        .to(house.rotation, { y: '+=6.28', duration: 0.5, ease: 'power2.inOut' }, 0)
        .to(house.position, { y: 3, duration: 0.5, ease: 'power2.in' }, 0)
        .to(house.scale, { x: 0.1, y: 0.1, z: 0.1, duration: 0.5, ease: 'power2.in' }, 0)
        .to(fogColor, {
          r: skyColorTarget.r,
          g: skyColorTarget.g,
          b: skyColorTarget.b,
          duration: 0.5,
          ease: 'power2.inOut',
          onUpdate: () => {
            scene.background.copy(fogColor)
          }
        }, 0)
        .to(ambientLight, { intensity: 0.3, duration: 0.5, ease: 'power2.inOut' }, 0)
        .to(sunLight, { intensity: 1, duration: 0.5, ease: 'power2.inOut' }, 0)
        .call(() => {
          ground.material = grassMaterial
          grassMaterial.color.setHex(0x000000)
        }, null, 0)
        .to(grassMaterial.color, {
          r: grassColorTarget.r,
          g: grassColorTarget.g,
          b: grassColorTarget.b,
          duration: 0.5,
          ease: 'power2.inOut'
        }, 0)
        .call(() => {
          onTransformComplete()
        }, null, 0.5)
        .to({}, { duration: 0.5 }, 0.5)
        .to(house.scale, { x: 1, y: 1, z: 1, duration: 0.8, ease: 'elastic.out(1, 0.5)' }, 1)
        .to(house.position, { y: 0, duration: 0.7, ease: 'bounce.out' }, 1.1)
    } else {
      // Transition back to basic mode
      const fogColor = scene.fog.color
      const blackTarget = new THREE.Color(0x000000)

      timeline
        .to(house.rotation, { y: '+=6.28', duration: 0.5, ease: 'power2.inOut' }, 0)
        .to(house.position, { y: 3, duration: 0.5, ease: 'power2.in' }, 0)
        .to(house.scale, { x: 0.1, y: 0.1, z: 0.1, duration: 0.5, ease: 'power2.in' }, 0)
        .to(fogColor, {
          r: 0,
          g: 0,
          b: 0,
          duration: 0.5,
          ease: 'power2.inOut',
          onUpdate: () => {
            scene.background.copy(fogColor)
          }
        }, 0)
        .to(ambientLight, { intensity: 0, duration: 0.5, ease: 'power2.inOut' }, 0)
        .to(sunLight, { intensity: 0, duration: 0.5, ease: 'power2.inOut' }, 0)
        .to(grassMaterial.color, {
          r: 0,
          g: 0,
          b: 0,
          duration: 0.5,
          ease: 'power2.inOut',
          onComplete: () => {
            ground.material = blackMaterial
          }
        }, 0)
        .call(() => {
          onTransformComplete()
        }, null, 0.5)
        .to({}, { duration: 0.5 }, 0.5)
        .to(house.scale, { x: 1, y: 1, z: 1, duration: 0.8, ease: 'elastic.out(1, 0.5)' }, 1)
        .to(house.position, { y: 0, duration: 0.7, ease: 'bounce.out' }, 1.1)
    }
  }

  if (isAdvanced) {
    performTransition(() => createAdvancedHouse())
  } else {
    performTransition(() => createBasicHouse())
  }
}

// ===== Basic House Function =====
const createBasicHouse = () => {
  // Clear current house (don't dispose, reuse resources)
  house.clear()

  // Rebuild basic house using preloaded geometries
  const wall = new THREE.Mesh(geometries.mainWall, wallMaterial)
  house.add(wall)

  const wall2 = new THREE.Mesh(geometries.sideWall, wallMaterial)
  wall2.position.set(1.25, 0, -0.225)
  house.add(wall2)

  const roofHeight = Math.sqrt(0.5 ** 2) / 2
  const roof = new THREE.Mesh(geometries.mainRoof, roofMaterial)
  roof.position.y = 0.55 + roofHeight
  roof.rotation.x = -Math.PI / 2
  house.add(roof)

  const roof2 = new THREE.Mesh(geometries.sideRoof, roofMaterial)
  roof2.position.set(1, 0.55 + roofHeight, -0.225)
  roof2.rotation.set(-Math.PI / 2, 0, -Math.PI / 2)
  house.add(roof2)

  const door = new THREE.Mesh(geometries.door, doorMaterial)
  door.position.set(0, -0.1, 0.751)
  house.add(door)

  const houseWindow = new THREE.Mesh(geometries.window, windowMaterial)
  houseWindow.position.set(1.25, 0, 0.33)
  house.add(houseWindow)

  // Remove advanced lights if they exist
  if (window.skyLight) {
    scene.remove(window.skyLight)
    window.skyLight = null
  }
  if (window.advancedSunLight) {
    scene.remove(window.advancedSunLight)
    window.advancedSunLight = null
  }
  if (window.fillLight) {
    scene.remove(window.fillLight)
    window.fillLight = null
  }
  
}

// ===== Event Handlers =====
window.addEventListener('resize', () => {
  sizes.width = window.innerWidth
  sizes.height = window.innerHeight
  camera.aspect = sizes.width / sizes.height
  camera.updateProjectionMatrix()
  renderer.setSize(sizes.width, sizes.height)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
})

document.body.appendChild(toggleButton)

// ===== Renderer =====
const renderer = new THREE.WebGLRenderer({ antialias: true })
document.body.appendChild(renderer.domElement)
renderer.setSize(sizes.width, sizes.height)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

// ===== Controls =====
const controls = new OrbitControls(camera, renderer.domElement)
controls.enableDamping = true
controls.dampingFactor = 0.05
controls.maxPolarAngle = Math.PI / 2 - 0.1
controls.minDistance = 2
controls.maxDistance = 15

// ===== Animation Loop =====
const clock = new THREE.Clock()

const tick = () => {
  const elapsedTime = clock.getElapsedTime()

  controls.update()
  renderer.render(scene, camera)

  window.requestAnimationFrame(tick)
}

tick()

// Initialize with basic house after everything is set up
createBasicHouse()
