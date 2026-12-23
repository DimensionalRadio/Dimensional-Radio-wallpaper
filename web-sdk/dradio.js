/*
 * 次元电台网页壁纸 SDK（可选辅助脚本，对应 window.dradio 1.4.0）
 * 宿主会在页面脚本运行前注入 window.dradio，这里只补充把画布推成灯效帧的便捷方法。
 * 用法：<script src="dradio.js"></script>，然后调用 Dradio.lighting.pushCanvas(canvas)。
 */
(() => {
  const bridge = window.dradio;
  if (!bridge) return;

  const MAX_PIXELS = 40000;
  let buffer = null;
  let bufferCtx = null;

  const fitSize = (width, height) => {
    const total = width * height;
    if (total <= MAX_PIXELS) return { width, height };
    const scale = Math.sqrt(MAX_PIXELS / total);
    return {
      width: Math.max(1, Math.floor(width * scale)),
      height: Math.max(1, Math.floor(height * scale))
    };
  };

  // 把 canvas / video / img 当前画面压到 40000 像素以内，转成宿主约定的 RGB 字节串推给灯光。
  const pushCanvas = (source) => {
    if (!source || !bridge.lighting.isAvailable()) return false;
    const sourceWidth = Math.floor(source.videoWidth || source.naturalWidth || source.width);
    const sourceHeight = Math.floor(source.videoHeight || source.naturalHeight || source.height);
    if (sourceWidth <= 0 || sourceHeight <= 0) return false;

    const size = fitSize(sourceWidth, sourceHeight);
    if (!buffer) {
      buffer = document.createElement('canvas');
      bufferCtx = buffer.getContext('2d', { willReadFrequently: true });
    }
    if (!bufferCtx) return false;

    buffer.width = size.width;
    buffer.height = size.height;
    bufferCtx.drawImage(source, 0, 0, size.width, size.height);

    const rgba = bufferCtx.getImageData(0, 0, size.width, size.height).data;
    const rgb = new Uint8Array(size.width * size.height * 3);
    for (let read = 0, write = 0; read < rgba.length; read += 4) {
      rgb[write++] = rgba[read];
      rgb[write++] = rgba[read + 1];
      rgb[write++] = rgba[read + 2];
    }

    let encoded = '';
    for (let offset = 0; offset < rgb.length; offset += 0x8000) {
      encoded += String.fromCharCode.apply(null, rgb.subarray(offset, offset + 0x8000));
    }
    bridge.lighting.setImageData(encoded, size.width, size.height);
    return true;
  };

  window.Dradio = Object.freeze({
    version: bridge.version,
    lighting: Object.freeze({
      isAvailable: () => bridge.lighting.isAvailable(),
      onAvailability: (callback) => bridge.lighting.onAvailability(callback),
      setColor: (color) => bridge.lighting.setColor(color),
      pushCanvas
    })
  });
})();