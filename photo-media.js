const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const url = file => './assets/' + file.split('/').map(encodeURIComponent).join('/');
let clipSequence = 0;

// Full-body views share a subject-height scale and centered frame within each look.
// This is a display transform only; neither the asset nor other uses are cropped.
export function characterMarkup(image, alt, loading = 'lazy') {
  const b = image.detailAlignment;
  if (!b || ![b.x,b.y,b.width,b.height,b.frameRatio].every(Number.isFinite)
      || b.x<0 || b.y<0 || b.width<=0 || b.height<=0 || b.frameRatio<=0
      || b.x+b.width>image.width || b.y+b.height>image.height
      || b.sourceWidth!==image.width || b.sourceHeight!==image.height) {
    return photoMarkup(image,alt,loading);
  }
  const source = url(image.file)+(image.assetVersion?'?v='+encodeURIComponent(image.assetVersion):'');
  const n = value => Number(value.toFixed(8));
  return `<svg class="cropped-photo aligned-character" viewBox="${n(-b.frameRatio/2)} -0.03 ${b.frameRatio} 1.06" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${escape(alt)}"><image href="${source}" x="${n(-(b.x+b.width/2)/b.height)}" y="${n(-b.y/b.height)}" width="${n(image.width/b.height)}" height="${n(image.height/b.height)}"/></svg>`;
}

export function validDisplayCrop(image) {
  const c = image.displayCrop;
  if (!c || ![image.width,image.height,c.x,c.y,c.width,c.height].every(Number.isFinite)) return null;
  if (c.x < 0 || c.y < 0 || c.width <= 0 || c.height <= 0 || c.x+c.width > image.width || c.y+c.height > image.height) return null;
  if ((c.sourceWidth && c.sourceWidth !== image.width) || (c.sourceHeight && c.sourceHeight !== image.height)) return null;
  return c;
}

// Crop only the displayed viewport. The source photograph stays unchanged.
export function photoMarkup(image, alt, loading = 'lazy', className = '') {
  const crop = validDisplayCrop(image);
  const classes = className ? ` class="${escape(className)}"` : '';
  const source = url(image.file)+(image.assetVersion?'?v='+encodeURIComponent(image.assetVersion):'');
  if (!crop) return `<img src="${source}" alt="${escape(alt)}" loading="${loading==='eager'?'eager':'lazy'}"${classes}>`;
  const id = `photo-clip-${++clipSequence}`;
  return `<svg class="cropped-photo${className?' '+escape(className):''}" viewBox="0 0 ${crop.width} ${crop.height}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${escape(alt)}"><defs><clipPath id="${id}" clipPathUnits="userSpaceOnUse"><rect width="${crop.width}" height="${crop.height}"/></clipPath></defs><image href="${source}" x="${-crop.x}" y="${-crop.y}" width="${image.width}" height="${image.height}" clip-path="url(#${id})"/></svg>`;
}
