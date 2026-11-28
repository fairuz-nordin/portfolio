const canvas = document.querySelector("#model");
const statusText = document.querySelector("#model-status");

async function loadCharacter() {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!gl) throw new Error("WebGL 2 is unavailable.");

  const response = await fetch("avatar.glb");
  if (!response.ok) throw new Error("Could not load avatar.glb.");

  // This viewer reads the single textured mesh in the supplied Tripo3D GLB.
  const data = await response.arrayBuffer();
  const header = new DataView(data);
  const jsonLength = header.getUint32(12, true);
  const asset = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 20, jsonLength)));
  const binary = 28 + jsonLength;
  const primitive = asset.meshes[0].primitives[0];

  const program = gl.createProgram();
  function attachShader(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, "#version 300 es\n" + source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  attachShader(gl.VERTEX_SHADER, `
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec2 uv;
    uniform float angle;
    uniform float aspect;
    uniform float portrait;
    uniform float horizontal;
    out vec2 texCoord;
    out vec3 surfaceNormal;
    void main() {
      float c = cos(angle), s = sin(angle);
      mat3 rotation = mat3(c,0.,-s, 0.,1.,0., s,0.,c);
      vec3 p = rotation * position;
      float scale = mix(1.76, 3.65, portrait);
      p.y -= .255 * portrait;
      gl_Position = vec4(p.x * scale / aspect + horizontal, p.y * scale, -p.z, 1.);
      surfaceNormal = rotation * normal;
      texCoord = uv;
    }
  `);
  attachShader(gl.FRAGMENT_SHADER, `
    precision mediump float;
    in vec2 texCoord;
    in vec3 surfaceNormal;
    uniform sampler2D colorMap;
    out vec4 color;
    void main() {
      float light = max(0., dot(normalize(surfaceNormal), normalize(vec3(-.4,.8,1.))));
      color = vec4(texture(colorMap, texCoord).rgb * (.72 + .28 * light), 1.);
    }
  `);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);

  function buffer(target, index) {
    const accessor = asset.accessors[index];
    const view = asset.bufferViews[accessor.bufferView];
    gl.bindBuffer(target, gl.createBuffer());
    gl.bufferData(target, new Uint8Array(data, binary + (view.byteOffset ?? 0), view.byteLength), gl.STATIC_DRAW);
    return accessor;
  }
  for (const [location, attribute, size] of [[0, "POSITION", 3], [1, "NORMAL", 3], [2, "TEXCOORD_0", 2]]) {
    const accessor = buffer(gl.ARRAY_BUFFER, primitive.attributes[attribute]);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, accessor.componentType, accessor.normalized ?? false, asset.bufferViews[accessor.bufferView].byteStride ?? 0, accessor.byteOffset ?? 0);
  }
  const indices = buffer(gl.ELEMENT_ARRAY_BUFFER, primitive.indices);
  const material = asset.materials[primitive.material];
  const image = asset.images[asset.textures[material.pbrMetallicRoughness.baseColorTexture.index].source];
  const imageView = asset.bufferViews[image.bufferView];
  const bitmap = await createImageBitmap(new Blob([
    new Uint8Array(data, binary + imageView.byteOffset, imageView.byteLength)
  ], { type: image.mimeType }));
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
  bitmap.close();
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);

  const angleLocation = gl.getUniformLocation(program, "angle");
  const aspectLocation = gl.getUniformLocation(program, "aspect");
  const portraitLocation = gl.getUniformLocation(program, "portrait");
  const horizontalLocation = gl.getUniformLocation(program, "horizontal");
  const story = document.querySelector(".scroll-story");
  const stage = document.querySelector(".stage");
  const title = document.querySelector(".hero");
  const about = document.querySelector(".about");
  const hint = document.querySelector(".scroll-hint");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = value => Math.max(0, Math.min(1, value));
  const smooth = value => value * value * (3 - 2 * value);
  let frame;
  function draw() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const progress = clamp(-story.getBoundingClientRect().top / Math.max(1, story.offsetHeight - stage.offsetHeight));
      const portrait = smooth(progress);
      const reveal = smooth(clamp((progress - .55) / .35));
      const mobile = matchMedia("(max-width: 650px)").matches;
      canvas.style.height = mobile ? `${100 - 38 * portrait}%` : "100%";
      title.style.opacity = 1 - smooth(clamp(progress / .6));
      about.style.opacity = reveal;
      about.style.transform = `translateY(${(1 - reveal) * 32}px)`;
      about.setAttribute("aria-hidden", String(reveal < .05));
      hint.style.opacity = 1 - clamp(progress * 6);
      const density = Math.min(devicePixelRatio, 2);
      const width = Math.round(canvas.clientWidth * density);
      const height = Math.round(canvas.clientHeight * density);
      if (!width || !height) return;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      // The source faces +X; turn it toward the camera before the scroll-driven 360° spin.
      gl.uniform1f(angleLocation, -Math.PI / 2 + (reducedMotion.matches ? 0 : progress * Math.PI * 2));
      gl.uniform1f(portraitLocation, portrait);
      gl.uniform1f(horizontalLocation, mobile ? 0 : -.48 * portrait);
      gl.uniform1f(aspectLocation, width / height);
      gl.drawElements(gl.TRIANGLES, indices.count, indices.componentType, indices.byteOffset ?? 0);
      statusText.hidden = true;
    });
  }
  window.addEventListener("scroll", draw, { passive: true });
  window.addEventListener("resize", draw);
  reducedMotion.addEventListener("change", draw);
  new ResizeObserver(draw).observe(canvas);
  draw();
}

loadCharacter().catch(error => {
  statusText.textContent = location.protocol === "file:"
    ? "Open this page through a local web server to load the 3D character."
    : "The 3D character could not load.";
  console.error(error);
});
