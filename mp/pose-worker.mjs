// Roda a detecção de corpo fora da thread principal para o jogo não travar.
import {FilesetResolver,PoseLandmarker} from './vision_bundle.mjs'
const base=new URL('.',import.meta.url).href
let lm
async function init(){
  const name=(await FilesetResolver.isSimdSupported())?'vision_wasm_internal':'vision_wasm_nosimd_internal'
  const loader=base+'wasm/'+name+'.js'
  // Em module workers o importScripts não funciona: carregamos o loader manualmente.
  ;(0,eval)(await (await fetch(loader)).text())
  self.importScripts=()=>{}
  const fs={wasmLoaderPath:loader,wasmBinaryPath:base+'wasm/'+name+'.wasm'}
  const op=d=>({baseOptions:{modelAssetPath:base+'pose_landmarker_lite.task',delegate:d},runningMode:'VIDEO',numPoses:2,minPoseDetectionConfidence:.4,minPosePresenceConfidence:.4,minTrackingConfidence:.4})
  try{lm=await PoseLandmarker.createFromOptions(fs,op('GPU'))}
  catch(e){(0,eval)(await (await fetch(loader)).text());lm=await PoseLandmarker.createFromOptions(fs,op('CPU'))}
}
const ready=init().then(()=>postMessage({ready:true}),e=>postMessage({error:String(e)}))
onmessage=async e=>{
  await ready
  const {bmp,ts,sent}=e.data
  let out=[]
  try{out=lm.detectForVideo(bmp,ts).landmarks.map(l=>l.map(p=>[p.x,p.y,p.visibility==null?1:p.visibility]))}catch(err){}
  bmp.close()
  postMessage({sent,landmarks:out})
}
