"use strict";

// Orthographic projection. The UV lookup, lighting, and ring geometry are static.
// Spinning the world only changes the longitude sampled at each pixel.
function createOrbit() {
  const globe = $("#globe");
  const ctx = globe.getContext("2d", { alpha: true });
  const canvas = $("#rings");
  const stars = $("#stars");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const size = globe.width;
  const radius = size / 2;
  const tau = 2 * Math.PI;
  const tilt = .24;
  let seed = 8093;
  const random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
  let enabled = false, moving = true, loaded = false;
  let angle = .06, velocity = 0, last = 0, frame = 0, startX = null;
  let texture, pixels, sphere, coords, shade, glow;
  let releaseTimer;
  const starField = stars.getContext("2d");
  for (let i = 0; i < 2150; i++) {
    const x = random() * stars.width, y = random() * stars.height;
    const r = .3 + Math.pow(random(), 6) * 1.4;
    starField.fillStyle = `rgba(197,218,255,${.16 + random() * .66})`;
    starField.beginPath();
    starField.arc(x, y, r, 0, tau);
    starField.fill();
    if (r > 1.63) {
      const spark = starField.createRadialGradient(x, y, 0, x, y, 12);
      spark.addColorStop(0, "#abcfffbb");
      spark.addColorStop(.4, "#739bff44");
      spark.addColorStop(1, "#5886ff00");
      starField.fillStyle = spark;
      starField.fillRect(x - 12, y - 12, 24, 24);
      starField.fillRect(x - 6, y, 12, .8);
      starField.fillRect(x, y - 6, .8, 12);
    }
  }

  // Draw the far and near halves on opposite layers. Thin gaps and granular
  // scattering break up the bands.
  for (const front of [false, true]) {
    const layer = (front ? canvas : $("#farRings")).getContext("2d");
    layer.translate(canvas.width / 2, canvas.height / 2);
    layer.scale(1, Math.sin(tilt));
    const gradient = layer.createLinearGradient(-790, 0, 790, 0);
    for (const [stop, value] of [[0,"#85b9fb"],[.22,"#d1efff"],[.52,"#99ceff"],[.72,"#7988de"],[1,"#a4c7fc"]]) {
      gradient.addColorStop(stop, value);
    }
    layer.strokeStyle = gradient;
    for (let r = 388; r < 795; r += .65) {
      const band = r < 435 ? .16 : r < 459 ? .035 : r < 582 ? .52 : r < 601 ? .01
        : r < 665 ? .36 : r < 672 ? 0 : r < 703 ? .16 : r < 733 ? .07 : .018;
      layer.lineWidth = .55 + random() * 1.1;
      layer.globalAlpha = Math.min(1, band * (.3 + random() * .78 + .23 * Math.cos(r * .31)));
      layer.beginPath();
      layer.arc(0, 0, r, 0, Math.PI, !front);
      layer.stroke();
    }
    for (const r of [419, 467, 544, 577, 611, 693, 725, 777]) {
      layer.lineWidth = 1.6;
      layer.globalAlpha = .52;
      layer.beginPath();
      layer.arc(0, 0, r, 0, Math.PI, !front);
      layer.stroke();
    }
    for (let i = 0; i < 14500; i++) {
      const a = random() * Math.PI, r = 415 + random() * 355;
      layer.globalAlpha = random() * .54;
      layer.fillStyle = "#dbf4ff";
      layer.fillRect(Math.cos(a) * r, Math.sin(a) * r * (front ? 1 : -1), 1.6, 4);
    }
  }

  function project() {
    const scratch = document.createElement("canvas");
    scratch.width = texture.width;
    scratch.height = texture.height;
    const source = scratch.getContext("2d");
    source.drawImage(texture, 0, 0);
    try {
      pixels = source.getImageData(0, 0, texture.width, texture.height).data;
    } catch {
      // file:// previews may prohibit reading even a sibling image into memory.
      return;
    }
    sphere = ctx.createImageData(size, size);
    coords = new Uint32Array(size * size);
    shade = new Float32Array(size * size);
    glow = new Float32Array(size * size);
    for (let i = 0; i < coords.length; i++) {
      const x = (i % size + .5) / radius - 1;
      const y = (Math.floor(i / size) + .5) / radius - 1;
      const z2 = 1 - x*x - y*y;
      if (z2 < 0) continue;
      const z = Math.sqrt(z2);
      const lat = y * Math.cos(tilt) - z * Math.sin(tilt);
      const lon = Math.atan2(x, z * Math.cos(tilt) + y * Math.sin(tilt));
      const row = Math.min(texture.height - 1, Math.floor((.5 + Math.asin(lat) / Math.PI) * texture.height));
      coords[i] = row * texture.width + Math.floor((.5 + lon / tau) * texture.width) % texture.width;
      const sun = -.54 * x - .78 * y + .14 * z;
      const shadow = y > .045 && y < .115 && x < -.18 ? .64 : 1;
      shade[i] = (.066 + Math.pow(Math.max(0, Math.min(1, sun + .15)), .65)) * shadow;
      glow[i] = (.22 + Math.max(0, sun)) * (Math.pow(1 - z, 3) * .75 + Math.pow(1 - z, 10) * 1.3);
      sphere.data[i * 4 + 3] = Math.min(255, z2 * 255 * radius);
    }
  }

  function paint() {
    const offset = Math.floor(angle * texture.width);
    if (!pixels) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(radius, radius, radius, 0, tau);
      ctx.clip();
      const left = size / 2 - (offset / texture.width + .5) * size * 2;
      for (let i = 0; i < 2; i++) ctx.drawImage(texture, left + i*size*2, 0, size*2, size);
      const shadow = ctx.createRadialGradient(.21*size, .07*size, 0, .21*size, .07*size, size);
      shadow.addColorStop(0, "#5ebaff22");
      shadow.addColorStop(.45, "#03133042");
      shadow.addColorStop(.72, "#030921ee");
      shadow.addColorStop(1, "#030921ff");
      ctx.fillStyle = shadow;
      ctx.fillRect(0, 0, size, size);
      ctx.restore();
      return;
    }
    const out = sphere.data;
    const mask = texture.width - 1; // The shipped cylindrical map is 2048 pixels wide.
    for (let i = 0; i < coords.length; i++) {
      const j = i * 4;
      if (!out[j + 3]) continue;
      const k = ((coords[i] & ~mask) | ((coords[i] + offset) & mask)) * 4;
      const light = shade[i], rim = glow[i];
      out[j] = pixels[k] * light + 3 + rim * 112;
      out[j+1] = pixels[k+1] * light + 6 + rim * 203;
      out[j+2] = pixels[k+2] * light + 19 + rim * 291;
    }
    ctx.putImageData(sphere, 0, 0);
  }

  function tick(now) {
    frame = 0;
    if (!enabled || document.hidden || !loaded || startX !== null || !moving || reduced.matches) return;
    const elapsed = Math.min(90, now - last);
    if (elapsed > 65 || Math.abs(velocity) > .00003) {
      angle = (angle + elapsed * (.000009 + velocity) + 1) % 1;
      velocity *= .92;
      last = now;
      paint();
    }
    frame = requestAnimationFrame(tick);
  }

  function wake() {
    if (!frame) frame = requestAnimationFrame(tick);
  }

  globe.addEventListener("pointerdown", event => {
    if (event.button !== 0 || !loaded) return;
    globe.setPointerCapture(event.pointerId);
    startX = event.clientX;
    velocity = 0;
  });
  globe.addEventListener("pointermove", event => {
    if (startX === null || !globe.hasPointerCapture(event.pointerId)) return;
    const dx = (startX - event.clientX) / globe.clientWidth * .4;
    velocity = Math.min(.0009, Math.max(-.0009, dx / 20));
    startX = event.clientX;
    angle = (angle + dx + 2) % 1;
    paint();
  });
  globe.addEventListener("lostpointercapture", () => { startX = null; wake(); });
  globe.addEventListener("keydown", event => {
    if (!loaded || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    angle = (angle + (event.key === "ArrowLeft" ? .04 : -.04) + 1) % 1;
    paint();
  });
  reduced.addEventListener("change", wake);
  // Large lookup buffers need not stay resident in every background new tab.
  document.addEventListener("visibilitychange", () => {
    clearTimeout(releaseTimer);
    if (document.hidden) {
      releaseTimer = setTimeout(() => {
        if (document.hidden && pixels) pixels = sphere = coords = shade = glow = null;
      }, 30000);
    } else {
      if (loaded && pixels === null) project();
      wake();
    }
  });
  return (visible, animate) => {
    enabled = visible;
    moving = animate;
    if (!enabled) return;
    if (!texture) {
      texture = new Image();
      texture.onload = () => {
        project();
        loaded = true;
        paint();
        wake();
      };
      texture.src = "scenes/zephyr.webp";
    }
    wake();
  };
}
