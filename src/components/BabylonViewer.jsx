// BabylonViewer.jsx
// Renders ring geometry in Babylon.js with PBR gold/platinum materials

import { useEffect, useRef, useCallback } from 'react'

export default function BabylonViewer({ meshData, metalColor, stoneColor, stoneVisible }) {
  const canvasRef = useRef(null)
  const engineRef = useRef(null)
  const sceneRef = useRef(null)
  const ringMeshRef = useRef(null)
  const stoneMeshRef = useRef(null)

  // Initialize Babylon engine + scene once
  useEffect(() => {
    let engine, scene, camera

    async function init() {
      const BABYLON = await import('@babylonjs/core')
      await import('@babylonjs/core/Meshes/meshBuilder')

      const canvas = canvasRef.current
      if (!canvas) return

      engine = new BABYLON.Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true })
      engineRef.current = engine

      scene = new BABYLON.Scene(engine)
      scene.clearColor = new BABYLON.Color4(0.04, 0.039, 0.034, 1)
      sceneRef.current = scene

      // Camera
      camera = new BABYLON.ArcRotateCamera('cam', -Math.PI / 4, Math.PI / 3, 55, BABYLON.Vector3.Zero(), scene)
      camera.lowerRadiusLimit = 25
      camera.upperRadiusLimit = 120
      camera.wheelDeltaPercentage = 0.01
      camera.attachControl(canvas, true)

      // Lighting — image-based + directional
      const hdrTexture = BABYLON.CubeTexture.CreateFromPrefilteredData(
        'https://assets.babylonjs.com/environments/environmentSpecular.env', scene
      )
      scene.environmentTexture = hdrTexture
      scene.environmentIntensity = 1.2

      const dirLight = new BABYLON.DirectionalLight('dir', new BABYLON.Vector3(-1, -2, -1), scene)
      dirLight.intensity = 1.5
      dirLight.position = new BABYLON.Vector3(30, 60, 30)

      const fillLight = new BABYLON.HemisphericLight('fill', new BABYLON.Vector3(0, 1, 0), scene)
      fillLight.intensity = 0.4
      fillLight.diffuse = new BABYLON.Color3(0.9, 0.85, 0.7)

      // Shadow
      const shadowGen = new BABYLON.ShadowGenerator(1024, dirLight)
      shadowGen.useBlurExponentialShadowMap = true

      // Ground (for shadow catch)
      const ground = BABYLON.MeshBuilder.CreateDisc('ground', { radius: 40, tessellation: 64 }, scene)
      ground.rotation.x = Math.PI / 2
      ground.position.y = -12
      ground.receiveShadows = true
      const groundMat = new BABYLON.PBRMaterial('groundMat', scene)
      groundMat.albedoColor = new BABYLON.Color3(0.04, 0.039, 0.034)
      groundMat.metallic = 0
      groundMat.roughness = 1
      ground.material = groundMat

      scene.shadowGeneratorRef = shadowGen

      engine.runRenderLoop(() => { if (scene) scene.render() })
      window.addEventListener('resize', () => engine.resize())
    }

    init()

    return () => {
      if (engineRef.current) {
        engineRef.current.stopRenderLoop()
        engineRef.current.dispose()
      }
    }
  }, [])

  // Update ring mesh when geometry changes
  useEffect(() => {
    if (!meshData || !sceneRef.current) return

    async function updateMesh() {
      const BABYLON = await import('@babylonjs/core')
      const scene = sceneRef.current

      // Dispose old ring mesh
      if (ringMeshRef.current) {
        ringMeshRef.current.dispose()
        ringMeshRef.current = null
      }

      const { positions, normals, indices } = meshData

      const mesh = new BABYLON.Mesh('ring', scene)
      const vertData = new BABYLON.VertexData()
      vertData.positions = Array.from(positions)
      vertData.normals = Array.from(normals)
      vertData.indices = Array.from(indices)
      vertData.applyToMesh(mesh)

      // Rotate so ring opening faces camera naturally
      mesh.rotation.x = Math.PI / 2

      // PBR material
      const mat = new BABYLON.PBRMaterial('ringMat', scene)
      mat.albedoColor = new BABYLON.Color3(metalColor.r, metalColor.g, metalColor.b)
      mat.metallic = metalColor.metallic
      mat.roughness = metalColor.roughness
      mat.environmentIntensity = 1.5
      mesh.material = mat

      // Shadows
      if (scene.shadowGeneratorRef) {
        scene.shadowGeneratorRef.addShadowCaster(mesh)
      }
      mesh.receiveShadows = true

      ringMeshRef.current = mesh
    }

    updateMesh()
  }, [meshData])

  // Update ring material when metal changes
  useEffect(() => {
    if (!ringMeshRef.current || !sceneRef.current) return
    async function updateMat() {
      const BABYLON = await import('@babylonjs/core')
      const mat = ringMeshRef.current.material
      if (!mat) return
      mat.albedoColor = new BABYLON.Color3(metalColor.r, metalColor.g, metalColor.b)
      mat.metallic = metalColor.metallic
      mat.roughness = metalColor.roughness
    }
    updateMat()
  }, [metalColor])

  // Update / add stone sphere
  useEffect(() => {
    if (!sceneRef.current) return
    async function updateStone() {
      const BABYLON = await import('@babylonjs/core')
      const scene = sceneRef.current

      if (stoneMeshRef.current) { stoneMeshRef.current.dispose(); stoneMeshRef.current = null }
      if (!stoneVisible || !stoneColor) return

      const stone = BABYLON.MeshBuilder.CreateSphere('stone', { diameter: 7, segments: 32 }, scene)
      stone.rotation.x = Math.PI / 2
      stone.position.y = 3 // sit above shank top (rotated)

      const mat = new BABYLON.PBRMaterial('stoneMat', scene)
      mat.albedoColor = new BABYLON.Color3(stoneColor.r, stoneColor.g, stoneColor.b)
      mat.metallic = 0
      mat.roughness = 0.0
      mat.alpha = 0.88
      mat.subSurface.isRefractionEnabled = true
      mat.subSurface.indexOfRefraction = 2.4
      stone.material = mat
      stoneMeshRef.current = stone
    }
    updateStone()
  }, [stoneColor, stoneVisible])

  return (
    <canvas
      ref={canvasRef}
      style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none' }}
    />
  )
}
