// Painted race numbers. Each contour is drawn on a 52 x 80 em box.
// Counters are real holes so that numbers can sit on either team colour.
const shapes={
 '0':'M16 1Q26 -2 39 1L50 12V62L36 78Q24 82 11 79L1 69V17ZM18 21V63L25 65L33 58V17L25 15Z',
 '1':'M7 12L25 0H39V64L48 63V80H5V65L19 64V24L8 29Z',
 '2':'M1 14L16 1L41 0L51 11V34L21 58L18 64L51 62L48 80H0V57L33 29V16L23 15L18 19V26L1 29Z',
 '3':'M1 17L5 1L49 0V14L32 32L44 33L51 40V65L37 79L11 80L1 70V58L18 55V63L28 65L33 60V46H14V37L33 16Z',
 '4':'M20 1H37L16 47H27V33L44 27V47L52 46V61H44V80H26V62H1V46Z',
 '5':'M4 1L51 0L47 16L20 17L18 30L40 27L50 36V66L36 79L12 80L1 69V57L17 55L19 64H29L33 59V44L25 43L18 47H1Z',
 '6':'M16 1L49 0L46 15L23 16L18 21V32L39 27L50 37V66L36 79L13 80L1 70V17ZM18 46V61L23 65H29L34 60V44Z',
 '7':'M2 1L51 0V16L23 80H4L32 17L18 18V26H1Z',
 '8':'M16 1L41 0L50 10V29L41 39L51 47V66L36 79L11 80L1 70V49L10 39L2 32V14ZM19 19V30L26 34L33 29V15H23ZM18 51V64L28 65L34 60V50L26 46Z',
 '9':'M16 1L39 0L51 11V64L36 79L2 80L5 65L29 63L34 58V47L12 52L1 41V16ZM18 20V35L33 32V16L23 15Z',
 ':':'M1 16L18 14V31L1 33ZM1 54L18 52V69L1 71Z',
 '.':'M3 64L20 62V79L3 80Z',
 '/':'M24 -3H35L10 84H-2Z',
 '-':'M4 35L43 33L41 47L2 49Z',
 '+':'M19 15L33 14V33L51 31V46L33 47V66L18 67V48L0 49V34L19 33Z',
 '×':'M0 23L10 12L26 28L42 12L52 21L36 39L52 56L42 67L26 50L10 68L0 57L16 39Z',
 'V':'M0 0H17L26 51L36 0H54L34 80H16Z'
}
for(const k in shapes)shapes[k]=new Path2D(shapes[k])
const width=k=>k===':'||k==='.'||k===' '?27:k==='/'?42:55
export function digits(c,str,x,y,size,color,align='center',outline=null,line=0){
 const chars=Array.from(String(str)),scale=size/80,w=chars.reduce((n,k)=>n+width(k),-3)
 c.save();c.translate(x,y);c.scale(scale,scale);c.transform(1,0,-.138,1,0,0)
 c.translate(align==='left'?0:align==='right'?-w:-w*.5,-40)
 c.lineJoin='round'
 for(const stroke of (outline&&line?[true,false]:[false])){
  c.save()
  c.lineWidth=line/scale;c.strokeStyle=outline||color;c.fillStyle=color
  for(const k of chars){
   const path=shapes[k]
   if(path){if(stroke)c.stroke(path);else c.fill(path,'evenodd')}
   c.translate(width(k),0)
  }
  c.restore()
 }
 c.restore()
}
const outlines={
 map:'M-19 -12L-7 -17L6 -11L19 -16V12L6 17L-7 11L-19 16ZM-14 -9V9L-9 7V-11ZM-4 -10V7L4 11V-6ZM9 -6V10L14 8V-8Z',
 day:'M-3 -21H3L2 -13H-2ZM3 21H-3L-2 13H2ZM21 -3V3L13 2V-2ZM-21 -3V3L-13 2V-2ZM12 -17L17 -12L10 -8L8 -10ZM-17 -12L-12 -17L-8 -10L-10 -8ZM-17 12L-12 17L-8 10L-10 8ZM17 12L12 17L8 10L10 8ZM10 0A10 10 0 1 1-10 0A10 10 0 1 1 10 0',
 night:'M-2 -18A18 18 0 1 0 18 4Q8 11 -1 3Q-8 -5 -2 -18ZM10 -19L12 -13L19 -11L12 -9L10 -2L8 -9L2 -11L8 -13Z',
 cup:'M-12 -16H12V-13H20Q21 2 10 4L3 9V12H10L12 17H-12L-10 12H-3V9L-10 4Q-21 2 -20 -13H-12ZM-16 -9Q-15 -2 -11 -2L-12 -9ZM16 -9H12L11 -2Q15 -2 16 -9ZM0 -12L-2 -7L-7 -7L-3 -3L-4 2L0 -1L4 2L3 -3L7 -7L2 -7Z',
 sound:'M-18 -6H-11L-1 -15V15L-11 6H-18ZM6 -10Q16 0 6 10L3 7Q10 0 3 -7ZM12 -15Q27 0 12 15L9 12Q20 0 9 -12Z',
 mute:'M-18 -6H-11L-1 -15V15L-11 6H-18ZM4 -6L7 -9L12 -3L17 -9L20 -6L15 0L20 6L17 9L12 3L7 9L4 6L9 0Z',
 layout:'M-11 -14H11Q17 -14 19 -4L21 10Q20 18 14 15L6 8H-6L-14 15Q-21 18 -21 10L-19 -4Q-17 -14 -11 -14ZM-12 -8V-4H-16V0H-12V4H-8V0H-4V-4H-8V-8ZM9 1A3 3 0 1 0 3 1A3 3 0 1 0 9 1ZM16 -5A3 3 0 1 0 10 -5A3 3 0 1 0 16 -5',
 options:'M-4 -20H4L5 -15L8 -13L13 -16L18 -10L15 -6L16 -3L21 -2V5L15 6L13 9L16 13L10 18L6 15L4 16L3 21H-5L-6 16L-9 14L-14 16L-18 10L-15 6L-16 3L-21 2V-5L-16 -6L-14 -9L-16 -14L-10 -18L-6 -15L-4 -16ZM8 0A8 8 0 1 0-8 0A8 8 0 1 0 8 0',
 flag:'M-13 -18H-9V17H-13ZM-7 -15Q-2 -19 5 -15Q11 -11 18 -15V3Q10 7 4 3Q-2 -1 -7 3ZM-19 14H-14V17H-8V14H7L14 19H-20Z',
 combat:'M-20 -18L-10 -16L12 5L16 1L19 5L15 10L20 15L15 20L10 15L5 19L1 16L5 12L-17 -10ZM20 -18L17 -10L8 -1L1 -8L10 -16ZM-8 1L-1 8L-6 12L-2 16L-5 20L-10 15L-15 20L-20 15L-15 10L-19 5L-16 2L-12 5Z',
 check:'M-17 -1L-11 -6L-4 2L12 -14L18 -8L-5 15Z',
 job:'M0 -18A9 9 0 1 0 .1 -18ZM-16 17Q-18 3 -5 2L0 8L5 2Q18 3 16 17Z',
 pause:'M-13 -16H-4V16H-13ZM4 -16H13V16H4Z',
 chat:'M-18 -15H18V9H2L-12 19V9H-18ZM-11 -6V0H-6V-6ZM-2 -6V0H3V-6ZM7 -6V0H12V-6Z',
 board:'M-18 16V-3H-8V16ZM-5 16V-17H5V16ZM8 16V-9H18V16Z',
 arrow:'M-14 -14L-3 -14L12 0L-4 15H-15L-3 0Z',
 spark:'M0 -21Q3 -4 16 0Q3 3 0 21Q-3 3 -16 0Q-3 -4 0 -21Z',
 star:'M0 -20L6 -6L21 -5L9 5L13 19L0 11L-13 19L-9 5L-21 -5L-6 -6Z',
}
for(const k in outlines)outlines[k]=new Path2D(outlines[k])
export function mark(c,key,x,y,size,color,stroke=null,weight=0){
 c.save();c.translate(x,y);c.scale(size/40,size/40);c.lineJoin='round'
 if(stroke){c.lineWidth=weight*40/size;c.strokeStyle=stroke;c.stroke(outlines[key])}
 c.fillStyle=color;c.fill(outlines[key],'evenodd');c.restore()
}
