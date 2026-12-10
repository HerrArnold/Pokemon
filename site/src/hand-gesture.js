/* Shared by Catch, MES and both TCG formats, mouse and touch. */
(function(root){
 function begin(x,y,scroller){return {x,y,scroller,left:scroller?.scrollLeft||0,mode:null};}
 function move(g,x,y){
   const dx=x-g.x,dy=y-g.y;
   if(!g.mode&&Math.hypot(dx,dy)>=8){
     if(Math.abs(dx)>=Math.abs(dy))g.mode='scroll';
     else if(dy<0)g.mode='play';
     else g.mode='cancel';
   }
   if(g.mode==='scroll'&&g.scroller)g.scroller.scrollLeft=g.left-dx;
   return g.mode;
 }
 root.TCGHandGesture={begin,move};
})(globalThis);
