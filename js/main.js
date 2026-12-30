const menuToggle=document.getElementById("menuToggle");
const navLinks=document.getElementById("navLinks");
if(menuToggle&&navLinks){
  menuToggle.addEventListener("click",()=>{
    const open=navLinks.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded",String(open));
    menuToggle.setAttribute("aria-label",open?"Close navigation":"Open navigation");
  });
  navLinks.querySelectorAll("a").forEach(link=>link.addEventListener("click",()=>{
    navLinks.classList.remove("open");
    menuToggle.setAttribute("aria-expanded","false");
    menuToggle.setAttribute("aria-label","Open navigation");
  }));
}
const year=document.getElementById("year");
if(year) year.textContent=new Date().getFullYear();

// Keep the KAI-LEMS emblem visible at the left of every interface header.
document.querySelectorAll("header").forEach(header=>{
  let brand=header.querySelector(".brand");
  if(!brand){
    brand=document.createElement("a");
    brand.className="brand interface-brand";
    brand.href=location.pathname.includes("/pages/")?"../index.html":"index.html";
    brand.setAttribute("aria-label","KAI-LEMS home");
    header.prepend(brand);
  }
  if(!brand.querySelector("img")){
    const emblem=document.createElement("img");
    emblem.className="brand-emblem";
    emblem.src="https://kwarastate.gov.ng/wp-content/uploads/2020/04/cropped-Kwara-Vector-logo-1.png";
    emblem.alt="Kwara State Government emblem";
    brand.insertBefore(emblem,brand.firstChild);
    const oldMark=brand.querySelector(".brand-mark");
    if(oldMark)oldMark.remove();
  }
});
