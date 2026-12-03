/* 第四單元封面的港口圖（取自方案乙「航海圖誌」，2026-12-03）。
   地圖重畫由方案乙那一串負責，可以整個換掉這個檔；svg 是 #vxMap（viewBox 480×540），樣式在 u4-book.css 的「封面港口圖」。 */
(function(){
/* --- 頁首的港口圖 --- */
function drawChart(){
  const svg=document.getElementById('vxMap');
  if(!svg||typeof d3==='undefined'||typeof LANDS==='undefined'||!LANDS.ea)return;
  const W=480,H=540,s=d3.select(svg);
  const proj=d3.geoMercator().fitExtent([[0,0],[W,H]],{type:'MultiPoint',coordinates:[[101,-7.5],[134,36.5]]});
  const path=d3.geoPath(proj);
  const grat=d3.geoGraticule().extent([[90,-20],[145,45]]).step([10,10]);
  s.append('path').attr('class','vx-grat').attr('d',path(grat()));
  const isTW=f=>{const b=d3.geoBounds(f);return b[0][0]>118&&b[1][0]<123&&b[0][1]>21&&b[1][1]<26;};
  s.append('g').selectAll('path').data(LANDS.ea).join('path').attr('class',f=>isTW(f)?'vx-land vx-tw':'vx-land').attr('d',path);
  const P={tw:[120.17,23.0],kl:[121.74,25.15],am:[118.08,24.48],mc:[113.54,22.19],mn:[120.98,14.6],ng:[129.87,32.75],bt:[106.8,-6.2],ml:[102.25,2.19]};
  const routes=[['bt','tw'],['tw','ng'],['am','tw'],['mn','kl'],['mc','ng'],['ml','mc']];
  const pt=k=>proj(P[k]);
  s.append('g').selectAll('path').data(routes).join('path').attr('class','vx-route').attr('d',([a,b])=>{
    const p=pt(a),q=pt(b),mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2,dx=q[0]-p[0],dy=q[1]-p[1];
    return `M${p}Q${mx+dy*.18},${my-dx*.18} ${q}`;});
  const LB=[['tw','大員','r'],['kl','雞籠','r'],['am','廈門','l'],['mc','澳門','l'],['mn','馬尼拉','r'],['ng','長崎','l'],['bt','巴達維亞','r'],['ml','麻六甲','r']];
  const g=s.append('g').selectAll('g').data(LB).join('g').attr('transform',d=>`translate(${pt(d[0])})`);
  g.append('circle').attr('r',d=>d[0]==='tw'?5:3.5).attr('class',d=>d[0]==='tw'?'vx-port here':'vx-port');
  g.append('text').attr('class',d=>d[0]==='tw'?'vx-pl here':'vx-pl').attr('x',d=>d[0]==='tw'?20:d[2]==='r'?9:-9).attr('y',d=>d[0]==='tw'?6:0).attr('dy','.35em')
    .attr('text-anchor',d=>d[2]==='r'?'start':'end').text(d=>d[1]);
  s.append('text').attr('class','vx-sea').attr('x',pt('mn')[0]-120).attr('y',pt('mn')[1]-40).text('南海');
  s.append('text').attr('class','vx-sea').attr('x',W-70).attr('y',H*0.42).text('太平洋');
}
drawChart();
})();
