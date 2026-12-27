// Shared navigation/footer. Static page markup remains the no-JavaScript fallback.
const header="<header class=\"site-header\"><a class=\"brand\" href=\"/\" aria-label=\"ENVISION home\"><img src=\"/assets/site/envision-nav.png\" width=\"512\" height=\"196\" alt=\"ENVISION\" decoding=\"async\"></a><nav class=\"desktop-nav\" aria-label=\"Main navigation\"><a href=\"/\" aria-current=\"page\">Home</a><a href=\"/about/\" >About</a><a href=\"/events/\" >Events</a><a href=\"/schedule/\" >Schedule</a><a href=\"/gallery/\" >Gallery</a><a href=\"/register/\" >Register</a><a href=\"/experiences/\" >3D Experiences</a><a href=\"/campus-map/\" >Campus Map</a></nav><button id=\"menu-open\" aria-haspopup=\"dialog\">Menu <span aria-hidden=\"true\">＋</span></button></header>",menu="<dialog id=\"site-menu\" aria-labelledby=\"menu-title\"><div class=\"menu-top\"><span id=\"menu-title\">BREAK THE FRAME / GO SOMEWHERE</span><button id=\"menu-close\" autofocus>Close ×</button></div><nav aria-label=\"Mobile navigation\"><a href=\"/\" aria-current=\"page\">Home</a><a href=\"/about/\" >About</a><a href=\"/events/\" >Events</a><a href=\"/schedule/\" >Schedule</a><a href=\"/gallery/\" >Gallery</a><a href=\"/register/\" >Register</a><a href=\"/experiences/\" >3D Experiences</a><a href=\"/campus-map/\" >Campus Map</a></nav></dialog>",footer="<footer class=\"site-footer\"><div class=\"footer-top\"><p>A LITTLE CURIOSITY.<br>A DIFFERENT PERSPECTIVE.</p><a href=\"/register/\">Find your place ↗</a></div><a class=\"footer-logo\" href=\"/\"><img src=\"/assets/site/envision-footer.png\" width=\"1600\" height=\"612\" alt=\"ENVISION\" decoding=\"async\"></a><nav aria-label=\"Footer navigation\"><a href=\"/\" >Home</a><a href=\"/about/\" >About</a><a href=\"/events/\" >Events</a><a href=\"/schedule/\" >Schedule</a><a href=\"/gallery/\" >Gallery</a><a href=\"/register/\" >Register</a><a href=\"/experiences/\" >3D Experiences</a><a href=\"/campus-map/\" >Campus Map</a><a href=\"/world/\">3D World ↗</a></nav><div class=\"footer-bottom\"><p>ENVISION / Thakur Shyamnarayan Degree College, Mumbai.<br><a href=\"https://www.tsdcmumbai.in/\" target=\"_blank\" rel=\"noopener\">Official college website ↗</a></p><p><a href=\"/city-credits.html\">City asset credits</a> · <a href=\"/vehicle-credits.html\">Vehicle credits</a><br>Current programme & registration details await official confirmation.</p></div></footer>";
export function mountChrome({home=false}={}){
  if(!home){
    document.querySelector('.site-header').outerHTML=header;
    document.querySelector('#site-menu').outerHTML=menu;
    document.querySelector('.site-footer').outerHTML=footer;
    for(const nav of document.querySelectorAll('.desktop-nav,#site-menu nav')){
      const campus=nav.querySelector('[href="/campus-map/"]');
      campus.textContent='Live Campus';
      const city=document.createElement('a');
      city.href='/world/';city.textContent='3D World';nav.append(city);
    }
  }
  const path=location.pathname.replace(/\/index\.html$/,'/');
  for(const link of document.querySelectorAll('.desktop-nav a,#site-menu nav a')){
    link.removeAttribute('aria-current');
    if(new URL(link.href,location.href).pathname===path)link.setAttribute('aria-current','page');
  }
  const opener=document.querySelector('#menu-open');
  opener.setAttribute('aria-controls','site-menu');
  opener.setAttribute('aria-expanded','false');
}
