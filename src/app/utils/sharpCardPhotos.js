// html2canvas draws CSS background images at their on-screen pixel size and then
// stretches them by `scale`, so card photos come out blurry in PDF/JPG downloads.
// Pass this as html2canvas's `onclone`: in the cloned page it swaps every
// [data-card-photo] background for an <img> cropped at the photo's full resolution
// (cover, centered at the top), which html2canvas draws without downsampling.

const MAX_OVERSAMPLE = 4; // a photo wider than 4x its box only adds file size

const loadImage = (src) => new Promise((resolve, reject) => {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => resolve(img);
  img.onerror = reject;
  img.src = src;
});

const sharpenPhoto = async (el) => {
  const match = /url\(["']?(.*?)["']?\)/.exec(el.style.backgroundImage);
  if (!match) return;

  const cs = el.ownerDocument.defaultView.getComputedStyle(el);
  const boxW = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const boxH = el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  if (boxW <= 0 || boxH <= 0) return;

  let dataUrl;
  try {
    const img = await loadImage(match[1]);
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const target = boxW / boxH;
    // Same crop as background-size: cover; background-position: center top
    const sw = iw / ih > target ? ih * target : iw;
    const sh = iw / ih > target ? ih : iw / target;
    const sx = (iw - sw) / 2;
    const outScale = Math.min(1, (boxW * MAX_OVERSAMPLE) / sw);

    const canvas = el.ownerDocument.createElement('canvas');
    canvas.width = Math.round(sw * outScale);
    canvas.height = Math.round(sh * outScale);
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, 0, sw, sh, 0, 0, canvas.width, canvas.height);
    dataUrl = canvas.toDataURL('image/png');
  } catch {
    return; // unreachable or cross-origin photo: keep the background as it was
  }

  const photo = el.ownerDocument.createElement('img');
  photo.className = el.className;
  photo.style.cssText = el.style.cssText;
  photo.style.backgroundImage = 'none';
  photo.src = dataUrl;
  el.replaceWith(photo);
};

export const sharpCardPhotos = (clonedDoc) =>
  Promise.all([...clonedDoc.querySelectorAll('[data-card-photo]')].map(sharpenPhoto));
