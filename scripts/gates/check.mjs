import { readFileSync } from 'node:fs'
import { gzipSync, brotliCompressSync, constants } from 'node:zlib'
import { chromium, firefox } from 'playwright'

const bytes = readFileSync(process.argv[2])
const br = brotliCompressSync(bytes, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } })
console.log('bytes raw/gzip9/br11', bytes.length, gzipSync(bytes, { level: 9 }).length, br.length)

async function probe(data) {
  const { instance } = await WebAssembly.instantiate(new Uint8Array(data))
  const { memory, step, buffer } = instance.exports
  const base = memory.grow(1) * 65536
  const ptr = buffer(base)
  const view = () => new Float32Array(memory.buffer, ptr, 1)
  const before = view()
  const x = step(1 / 120)
  if (ptr !== base || ptr % 4 || before[0] !== x || Math.abs(x - 64 / 120) > 1e-6)
    throw Error('bad step or pointer')
  memory.grow(1)
  const after = view()
  if (before.byteLength || after[0] !== x) throw Error('growth check failed')
  if (typeof document === 'undefined') return { ptr, x }

  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 16
  const gl = canvas.getContext('webgl2')
  if (!gl) throw Error('WebGL2 unavailable')
  const program = gl.createProgram()
  function attach(type, source) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, '#version 300 es\n' + source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program, shader)
  }
  attach(gl.VERTEX_SHADER, `
    layout(location=0) in float offsetX;
    void main() {
      vec2 p = vec2[3](vec2(-.4,-.5), vec2(.4,-.5), vec2(0.,.5))[gl_VertexID];
      p.x += gl_InstanceID == 0 ? offsetX : -offsetX;
      gl_Position = vec4(p,0.,1.);
    }`)
  attach(gl.FRAGMENT_SHADER, 'precision highp float; out vec4 c; void main(){ c=vec4(1.,0.,0.,1.); }')
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, after, gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 1, gl.FLOAT, false, 0, 0)
  gl.vertexAttribDivisor(0, 2)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0,1,2]), gl.STATIC_DRAW)
  gl.drawElementsInstanced(gl.TRIANGLES, 3, gl.UNSIGNED_SHORT, 0, 2)
  const pixel = new Uint8Array(4)
  for (const col of [4, 12, 8]) {
    gl.readPixels(col, 8, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
    if (pixel[0] !== (col === 8 ? 0 : 255) || gl.getError()) throw Error('bad pixel at ' + col)
  }
  return { ptr, x, instances: 2 }
}

console.log('Node', await probe(bytes))
for (const engine of [chromium, firefox]) {
  const browser = await engine.launch(engine === chromium
    ? { args: ['--enable-unsafe-swiftshader'] }
    : { headless: false, firefoxUserPrefs: { 'webgl.force-enabled': true } })
  try {
    for (const mobile of engine === chromium ? [false, true] : [false]) {
      const page = await browser.newPage(mobile
        ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }
        : { viewport: { width: 1280, height: 720 } })
      console.log(engine.name(), browser.version(), page.viewportSize(), await page.evaluate(probe, [...bytes]))
    }
  } finally {
    await browser.close()
  }
}
