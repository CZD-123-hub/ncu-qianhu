// Local metres (+X east, +Z south). Match tools/geo.mjs and the existing DEM.
export const centre = { lat: 28.6575, lon: 115.7963 };
const radians = Math.PI / 180;

// Representative days for the four simulated seasons, China Standard Time.
// An approximate solar ephemeris, not a weather service.
export function sunVector(hour, season) {
  const day = ({ spring: 94, summer: 201, autumn: 284, winter: 355 })[season] ?? 201;
  const b = 2 * Math.PI * (day - 81) / 365;
  const correction = 9.87 * Math.sin(2*b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
  const angle = ((hour - 12) * 15 + centre.lon - 120 + correction / 4) * radians;
  const dec = 23.44 * radians * Math.sin(b);
  const lat = centre.lat * radians;
  const axial = Math.cos(dec) * Math.cos(angle);
  return {
    x: -Math.cos(dec) * Math.sin(angle),
    y: Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * axial,
    z: Math.sin(lat) * axial - Math.cos(lat) * Math.sin(dec),
  };
}

// Store the rendered road triangles rather than a second approximation from the DEM.
export class StreetHeights {
  cells = new Map();
  add(positions, indices) {
    for (let i=0; i<indices.length; i+=3) {
      const [a,b,c] = [indices[i]*3,indices[i+1]*3,indices[i+2]*3];
      const x=positions[a], y=positions[a+1], z=positions[a+2];
      const ux=positions[b]-x, uz=positions[b+2]-z, vx=positions[c]-x, vz=positions[c+2]-z;
      const det=ux*vz-uz*vx;
      if (Math.abs(det)<1e-7) continue;
      const triangle={x,y,z,ux,uz,vx,vz,uy:positions[b+1]-y,vy:positions[c+1]-y,det};
      for(let p=Math.floor((x+Math.min(0,ux,vx))/16);p<=Math.floor((x+Math.max(0,ux,vx))/16);p++){
        for(let q=Math.floor((z+Math.min(0,uz,vz))/16);q<=Math.floor((z+Math.max(0,uz,vz))/16);q++){
          const key=p*65536+q;
          if(!this.cells.has(key)) this.cells.set(key,[]);
          this.cells.get(key).push(triangle);
        }
      }
    }
  }
  height(x,z,ground) {
    const list=this.cells.get(Math.floor(x/16)*65536+Math.floor(z/16));
    if(!list) return ground;
    for(const t of list) {
      const dx=x-t.x, dz=z-t.z;
      const u=(dx*t.vz-dz*t.vx)/t.det, v=(dz*t.ux-dx*t.uz)/t.det;
      if(u>=-1e-6 && v>=-1e-6 && u+v<=1.000001) ground=Math.max(ground,t.y+u*t.uy+v*t.vy);
    }
    return ground;
  }
}

// A two-metre grid sampling distance to actual polygon edges, including islands.
// Only touch a narrow strip around each edge. Rebuilt from world.json on load.
export function shoreField(polys) {
  const size=2560, values=new Uint8Array(size*size);
  for(const poly of polys) for(const ring of [poly.outer,...(poly.holes || [])]){
    if(!ring?.length)continue;
    for(let i=0; i<ring.length; i++){
      const [x,z]=ring[i], [x2,z2]=ring[(i+1)%ring.length];
      const steps=Math.max(1,Math.ceil(Math.hypot(x2-x,z2-z)));
      for(let s=0;s<steps;s++){
        const px=(x+(x2-x)*s/steps)/2+size/2-0.5, pz=(z+(z2-z)*s/steps)/2+size/2-0.5;
        for(let a=Math.max(0,Math.ceil(px-5));a<=Math.min(size-1,px+5);a++){
          for(let b=Math.max(0,Math.ceil(pz-5));b<=Math.min(size-1,pz+5);b++){
            const k=b*size+a;
            values[k]=Math.max(values[k],Math.round(255*(1-Math.sqrt((px-a)**2+(pz-b)**2)/5)));
          }
        }
      }
    }
  }
  return {values,size};
}

// Shared artistic weather response, not a live wind measurement.
export function breeze(weather,t) {
  const strength=({rain:1.55,overcast:1.05,after_rain:0.85,fog:0.38})[weather] ?? 0.73;
  return strength*(1+0.16*Math.sin(t*0.54)+0.095*Math.sin(t*1.35));
}
