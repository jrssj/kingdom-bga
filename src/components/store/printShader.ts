const vertexSource = `
attribute vec2 position;
varying vec2 uv;
void main() {
  uv = position * .5 + .5;
  gl_Position = vec4(position, 0., 1.);
}`

const fragmentSource = `
precision mediump float;
varying vec2 uv;
uniform vec2 pointer;
uniform float aspect;

void main() {
  vec2 delta = (uv - pointer) * vec2(aspect, 1.);
  float radius = length(delta);
  vec2 drift = delta + .018 * sin(delta.yx * 48.) * exp(-radius * 7.);
  float lens = 1. - smoothstep(.035, .28, radius);
  float screen = pow(.5 + .5 * cos(length(drift) * 273. + drift.x * 14.), 8.);
  float raster = .65 + .35 * step(.18, fract(gl_FragCoord.y / 4.));
  gl_FragColor = vec4(.78, .84, 1., screen * lens * raster * .27);
}`

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader
  gl.deleteShader(shader)
  return null
}

/** Trama de tinta local al puntero, sobre el cartel vectorial permanente. */
export function mountPrintShader(element: HTMLElement, canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true })
  if (!gl) return
  const program = gl.createProgram()
  const vertex = compile(gl, gl.VERTEX_SHADER, vertexSource)
  const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource)
  const buffer = gl.createBuffer()

  const release = () => {
    gl.deleteBuffer(buffer)
    gl.deleteShader(vertex)
    gl.deleteShader(fragment)
    gl.deleteProgram(program)
  }
  if (!program || !vertex || !fragment || !buffer) return release()
  gl.attachShader(program, vertex)
  gl.attachShader(program, fragment)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return release()
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const position = gl.getAttribLocation(program, 'position')
  gl.enableVertexAttribArray(position)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
  const pointer = gl.getUniformLocation(program, 'pointer')
  const aspect = gl.getUniformLocation(program, 'aspect')

  let frame = 0
  let visible = true
  let lost = false
  let point: { x: number; y: number } | undefined
  const clear = () => {
    point = undefined
    cancelAnimationFrame(frame)
    frame = 0
    canvas.style.opacity = '0'
  }
  const draw = () => {
    frame = 0
    if (!visible || lost || !point || document.hidden) return
    const rect = canvas.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const ratio = Math.min(devicePixelRatio, 1.25, 800 / Math.max(rect.width, rect.height))
    const width = Math.max(1, Math.round(rect.width * ratio))
    const height = Math.max(1, Math.round(rect.height * ratio))
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }
    gl.viewport(0, 0, width, height)
    gl.uniform1f(aspect, rect.width / rect.height)
    gl.uniform2f(pointer, (point.x - rect.left) / rect.width, 1 - (point.y - rect.top) / rect.height)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    canvas.style.opacity = '1'
  }
  const move = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' || !visible || lost) return
    point = { x: event.clientX, y: event.clientY }
    if (!frame) frame = requestAnimationFrame(draw)
  }
  const disable = () => { lost = true; clear() }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (!visible) clear()
  })
  observer.observe(element)
  canvas.addEventListener('webglcontextlost', disable)
  element.addEventListener('pointermove', move, { passive: true })
  element.addEventListener('pointerleave', clear)
  document.addEventListener('visibilitychange', clear)

  return () => {
    clear()
    observer.disconnect()
    canvas.removeEventListener('webglcontextlost', disable)
    element.removeEventListener('pointermove', move)
    element.removeEventListener('pointerleave', clear)
    document.removeEventListener('visibilitychange', clear)
    release()
  }
}
