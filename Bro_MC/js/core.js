const c=document.querySelector('canvas'),g=c.getContext('2d'),panel=document.querySelector('section'),pauseBtn=document.querySelector('#pause')
const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),w,h)}
let seed=314
function rand(n){seed=seed*16807%2147483647;return Math.floor(seed*n/2147483647)}
