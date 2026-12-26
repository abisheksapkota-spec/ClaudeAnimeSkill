import { lerp } from './util.js';import { FLAT, FMOOD } from './flat.js';
const M=(o)=>({top:[.010,.022,.075],mid:[.035,.085,.24],hor:[.16,.27,.52],key:[.56,.69,1],ki:2.3,sky:[.21,.33,.87],gnd:[.033,.052,.20],hi:1.0,fog:[.075,.13,.30],fd:.018,lan:1,ecl:0,glow:1,moon:[.93,1.0,1.10],snow:[.85,.95,1.2],shC:[.02,.03,.09],tint:[1,1,1],puff:[1,1,1],...o});
const NMOOD={night:M({}),dim:M({lan:.35}),dusk:M({lan:.6}),evening:M({}),
  blood:M({top:[.010,.003,.012],mid:[.060,.012,.030],hor:[.25,.045,.055],key:[1,.34,.30],ki:1.75,sky:[.20,.10,.34],gnd:[.10,.018,.045],hi:.95,fog:[.10,.026,.050],fd:.026,lan:0,ecl:1,snow:[1.0,.62,.60],shC:[.05,.008,.025],tint:[.75,.35,.42],puff:[.95,.50,.60]}),
  still:M({top:[.006,.008,.035],mid:[.03,.022,.085],hor:[.13,.07,.20],key:[.62,.52,.95],ki:1.4,sky:[.16,.20,.62],gnd:[.05,.03,.14],hi:.9,fog:[.055,.040,.12],fd:.024,lan:0,ecl:1,snow:[.75,.85,1.25],shC:[.02,.014,.06],tint:[.55,.5,.9],puff:[.62,.58,1.0]}),
  bright:M({top:[.014,.036,.115],mid:[.055,.135,.36],hor:[.24,.40,.74],key:[.72,.84,1],ki:2.3,sky:[.27,.41,1.0],gnd:[.07,.11,.32],hi:1.0,fog:[.10,.18,.40],fd:.015,lan:0,glow:1.35,moon:[1.12,1.2,1.32],puff:[1.15,1.15,1.15]})};
export const MOOD=FLAT?FMOOD:NMOOD;
export const mm=(a,b,k)=>{const o={};for(const q in a)o[q]=Array.isArray(a[q])?a[q].map((x,i)=>lerp(x,b[q][i],k)):lerp(a[q],b[q],k);return o};
