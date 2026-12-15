const titles = [
  {id:1,title:"Midnight Run",year:2025,genre:"Action",tone:"tone-1"},
  {id:2,title:"The Last Chapter",year:2024,genre:"Drama",tone:"tone-2"},
  {id:3,title:"Beyond the Stars",year:2025,genre:"Sci-Fi",tone:"tone-3"},
  {id:4,title:"Summer Days",year:2023,genre:"Comedy",tone:"tone-4"},
  {id:5,title:"Hidden Truth",year:2024,genre:"Drama",tone:"tone-5"},
  {id:6,title:"Wild Horizon",year:2025,genre:"Action",tone:"tone-6"}
];
let activeFilter = "All";
let saved = JSON.parse(localStorage.getItem("moviezone-watchlist") || "[]");
const grid = document.querySelector("#movieGrid");
const search = document.querySelector("#searchInput");
function render(){
  const query = search.value.trim().toLowerCase();
  const visible = titles.filter(item => (activeFilter==="All" || item.genre===activeFilter) && item.title.toLowerCase().includes(query));
  grid.innerHTML = visible.length ? visible.map(item => `
    <article class="movie-card">
      <div class="movie-art ${item.tone}"><span>${item.title.toUpperCase()}</span></div>
      <div class="card-meta"><div><h3>${item.title}</h3><small>${item.year} · ${item.genre}</small></div>
      <button class="save-button ${saved.includes(item.id)?"saved":""}" data-save="${item.id}" aria-label="${saved.includes(item.id)?"Remove from":"Add to"} watchlist">${saved.includes(item.id)?"♥":"♡"}</button></div>
    </article>`).join("") : '<p>No titles found. Try another search.</p>';
  renderWatchlist();
}
function renderWatchlist(){
  const el = document.querySelector("#watchlistItems");
  const items = titles.filter(item => saved.includes(item.id));
  el.textContent = items.length ? items.map(item => item.title + " (" + item.year + ")").join(" · ") : "Your watchlist is empty. Add a title using the ♡ button.";
}
document.querySelectorAll(".filter").forEach(button => button.addEventListener("click",()=>{
  document.querySelector(".filter.active")?.classList.remove("active");
  button.classList.add("active"); activeFilter=button.dataset.filter; render();
}));
search.addEventListener("input",render);
grid.addEventListener("click",event=>{
  const button=event.target.closest("[data-save]"); if(!button)return;
  const id=Number(button.dataset.save);
  saved=saved.includes(id)?saved.filter(value=>value!==id):[...saved,id];
  localStorage.setItem("moviezone-watchlist",JSON.stringify(saved)); render();
});
render();