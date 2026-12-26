// Both portals use the same browser storage.
const key = 'hallbite-v1'
let db = JSON.parse(localStorage.getItem(key)) || sampleData()
const main = document.querySelector('main')
const dialog = document.querySelector('dialog')
const notice = document.querySelector('#notice')
let admin = false
let timer
const now = new Date()
const today = now.getDay()
let day = today
const dish = id => db.dishes.find(d => d.id === id)
const average = d => d.count ? d.total / d.count : 0
const ranked = () => db.dishes.filter(d=>d.count).sort((a,b)=>average(b)-average(a))

// Escape user text before displaying it in HTML.
function safe(value) {
  return String(value).replaceAll('&','&amp;').replaceAll('<','&lt;')
    .replaceAll('>','&gt;').replaceAll('"','&quot;')
}
function message(text) {
  notice.textContent = text
  clearTimeout(timer)
  timer = setTimeout(()=>notice.textContent='',2800)
}
function save(text) {
  try {
    localStorage.setItem(key,JSON.stringify(db))
  } catch {
    db = JSON.parse(localStorage.getItem(key)) || sampleData()
    alert('Storage full. Try a smaller image or an image URL.')
    return
  }
  dialog.close()
  render()
  message(text)
}
function select(name,list,value,all='') {
  return `<select name="${name}" aria-label="${name}">
    ${all ? `<option value="">${all}</option>` : ''}
    ${list.map(item=>`<option ${item===value?'selected':''}>${item}</option>`).join('')}
  </select>`
}
function score(d) {
  return `<b class="score"><i>★</i> ${d.count?average(d).toFixed(1):'New'}</b>`
}
function photo(d) {
  return `<img src="${safe(d.image)}" alt="${safe(d.name)}" onerror="this.onerror=null;this.src='images/bowl.svg'">`
}
function info(d) {
  return `<div class="grow"><strong>${safe(d.name)}</strong><small>${d.type}</small></div>`
}
function home() {
  const daily = db.menu.filter(m=>m.day===today)
  const slot = daily.find(m=>m.special) || daily[0]
  const d = slot && dish(slot.id)
  const date = now.toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long'})
  main.innerHTML = `<div class="row welcome"><h1>Welcome back!</h1><span>SNVH Hall &nbsp; · &nbsp; ${date}</span></div>
    <section class="hero">${d?photo(d):''}
      <div><b class="tag">✦ &nbsp; ${slot?.special?'Today’s special':'Today’s menu'}</b>
      <h2>${d?safe(d.name):'Menu coming soon'}</h2>
      ${d?`<p>${meals[slot.meal]} &nbsp; · &nbsp; ${d.type} &nbsp; · &nbsp; ${score(d)}</p>`:''}
      <a class="button" href="#menu">View mess menu &nbsp; →</a></div>
    </section>
    <div class="columns"><section>
      <div class="row"><h2>Top-rated dishes</h2><a href="#ratings">Rate food →</a></div>
      ${ranked().slice(0,3).map((food,i)=>`<div class="row item">
        <b class="rank">0${i+1}</b>${photo(food)}${info(food)}${score(food)}</div>`).join('')||'No ratings yet.'}
    </section>${poll(0)}</div>
    ${db.polls.length>1?'<a href="#community">View all polls →</a>':''}`
}

function menu() {
  main.innerHTML = `<h1>Mess Menu</h1>
    <form id="filters" class="row">
      <input name="query" type="search" placeholder="Search dishes across the week" aria-label="Search dishes">
      ${select('Day',days,days[day],'All days')}
      ${select('Meal',meals,'','All meals')}
      ${select('Type',[...types,'Special'],'','All types')}
    </form><div id="days" class="row"></div><div id="results"></div>`
  const form = document.querySelector('#filters')
  form.onsubmit = event=>event.preventDefault()
  form.oninput = event=>{
    if(event.target.name==='query') form.Day.value=form.query.value?'':days[today]
    showMenu()
  }
  showMenu()
}
function showMenu() {
  const f = document.querySelector('#filters')
  const query = f.query.value.trim().toLowerCase()
  day = days.indexOf(f.Day.value)
  document.querySelector('#days').innerHTML = days.map((name,i)=>`
    <button class="${day===i?'active':''}" onclick="document.querySelector('#filters').Day.value='${name}';showMenu()">${name.slice(0,3)}</button>`).join('')
  let html = ''
  days.forEach((name,i)=>{
    if(day!==-1 && day!==i) return
    let groups = ''
    meals.forEach((meal,j)=>{
      if(f.Meal.value && f.Meal.value!==meal) return
      const matches = db.menu.filter(m=>{
        const d=dish(m.id)
        const type=f.Type.value
        return m.day===i && m.meal===j && d.name.toLowerCase().includes(query)
          && (!type || type===d.type || (type==='Special' && m.special))
      })
      if(!matches.length && (query || f.Type.value || f.Meal.value)) return
      groups += `<section><h3>${meal}</h3>${matches.map(m=>{
        const d=dish(m.id)
        return `<div class="item">${photo(d)}<div class="row"><strong>${safe(d.name)}</strong>${score(d)}</div>
          <small>${d.type} ${m.special?' · ✦ Special':''}</small><p>${safe(d.description)}</p></div>`
      }).join('')||'No dishes scheduled.'}</section>`
    })
    if(groups) html+=`<h2>${name}${i===today?' · Today':''}</h2><div class="grid">${groups}</div>`
  })
  document.querySelector('#results').innerHTML = html || '<p>No matching dishes. Try another name or clear a filter.</p>'
}

function ratings() {
  const list = ranked()
  main.innerHTML = `<h1>KGP Food-O-Meter</h1><p>Select a star to submit your rating. Choose again to update it.</p>
    <div class="columns">${[...list,...db.dishes.filter(d=>!d.count)].map(d=>`
    <section><div class="row">${photo(d)}${info(d)}${score(d)}</div>
    <div class="row stars"><div>${[1,2,3,4,5].map(n=>`<button aria-label="Rate ${safe(d.name)} ${n} stars" class="${n<=d.mine?'gold':''}" onclick="rate(${d.id},${n})">★</button>`).join('')}</div>
    <small>${!d.count?'Unrated':d===list[0]?'★ Highest this week':d===list.at(-1)?'Lowest rated':average(d)>=4.3?'Popular':d.count+' ratings'}</small></div></section>`).join('')}</div>`
}
function rate(id,n) {
  const d=dish(id)
  if(!d.mine) d.count++
  d.total+=n-(d.mine||0)
  d.mine=n
  save('Rating submitted')
}

// Voting is limited to one choice per browser profile per poll.
function poll(index,manage=false) {
  const p=db.polls[index]
  const total=p.votes.reduce((sum,v)=>sum+v,0)
  const high=Math.max(...p.votes)
  const open=!manage && p.choice===null
  return `<section><div class="row"><h2>The Great Mess Poll</h2>
    ${manage?`<button onclick="editPoll(${index})">Edit</button>`:'<small class="live">● Live</small>'}</div>
    <p>${safe(p.question)}</p>
    ${p.options.map((option,i)=>{
      const pct=total?Math.round(100*p.votes[i]/total):0
      const leader=high && p.votes[i]===high
      return `<button class="vote ${leader?'leader':''}" style="--pct:${pct}%" ${open?'':'disabled'} onclick="vote(${index},${i})">
        <span>${p.choice===i?'✓ ':''}${safe(option)} ${leader?'★':''}</span><b>${pct}%</b></button>`
    }).join('')}
    <small>${total} votes · ${open?'Tap a choice to vote':manage?'★ Leading choice':'Vote recorded'} </small></section>`
}
function vote(index,i) {
  const p=db.polls[index]
  if(p.choice!==null) return
  p.votes[i]++
  p.choice=i
  save('Vote recorded')
}
function board(manage=false) {
  return `<section><h2>Feedback board</h2>${db.feedback.map((f,i)=>`
    <div class="item"><div class="row"><b>${f.category}</b>
    ${manage?select('Status',statuses,f.status).replace('<select',`<select onchange="db.feedback[${i}].status=this.value;save('Status updated')"`):`<small class="live">${f.status}</small>`}</div>
    <p>${safe(f.text)}</p><small>Anonymous · ${f.date}</small></div>`).join('')||'<p>No feedback yet.</p>'}</section>`
}
function community() {
  main.innerHTML=`<h1>Community &amp; Feedback</h1><div class="columns"><div>
    ${db.polls.map((p,i)=>poll(i)).join('')}</div><div>
    <section><h2>Anonymous feedback</h2><form id="feedback">
      <label>Category ${select('category',categories)}</label>
      <label>Your suggestion<textarea name="suggestion" maxlength="600" required placeholder="What could the mess improve?"></textarea></label>
      <button>Submit feedback</button></form></section>${board()}</div></div>`
  document.querySelector('#feedback').onsubmit=event=>{
    event.preventDefault()
    const f=event.target
    const text=f.suggestion.value.trim()
    if(!text) return message('Please enter a suggestion.')
    db.feedback.unshift({category:f.category.value,text,status:'Pending',date:new Date().toLocaleDateString('en-IN')})
    save('Feedback submitted')
  }
}
// Demo login only. A real campus deployment needs a server to check permissions.
function dashboard() {
  if(!admin) {
    main.innerHTML=`<section class="login"><h1>Admin login</h1><form>
      <label>Username<input name="user" required autocomplete="username"></label>
      <label>Password<input type="password" name="password" required autocomplete="current-password"></label>
      <button>Log in</button></form></section>`
    main.querySelector('form').onsubmit=event=>{
      event.preventDefault()
      const f=event.target
      if(f.user.value!=='admin'||f.password.value!=='mess123') return message('Incorrect username or password.')
      admin=true
      dashboard()
    }
    return
  }
  const sum=db.dishes.reduce((s,d)=>s+d.total,0)
  const count=db.dishes.reduce((s,d)=>s+d.count,0)
  const stats=[
    ['Dishes',db.dishes.length],['Average rating',count?(sum/count).toFixed(2):'—'],
    ['Top dish',safe(ranked()[0]?.name||'—')],['Feedback',db.feedback.length],
    ...statuses.map(status=>[status,db.feedback.filter(f=>f.status===status).length]),
    ['Latest poll votes',db.polls[0].votes.reduce((a,b)=>a+b,0)]
  ]
  main.innerHTML=`<div class="row"><h1>Mess Admin</h1><button onclick="admin=false;render()">Log out</button></div>
    <div class="grid">${stats.map(([label,value])=>`<section><small>${label}</small><strong>${value}</strong></section>`).join('')}</div>
    <section><div class="row"><h2>Weekly menu</h2><button onclick="editDish()">Add dish</button></div>
    ${select('Day',days,days[day]||days[today])}<div id="entries"></div></section>
    <div class="columns"><div><section><div class="row"><h2>Polls</h2><button onclick="editPoll()">New poll</button></div></section>
    ${db.polls.map((p,i)=>poll(i,true)).join('')}</div><div>
    <section><h2>Feedback by category</h2>${categories.map(c=>`<p>${c} · ${db.feedback.filter(f=>f.category===c).length}</p>`).join('')}</section>
    ${board(true)}</div></div>`
  const picker=main.querySelector('select')
  picker.onchange=()=>{
    day=days.indexOf(picker.value)
    document.querySelector('#entries').innerHTML=meals.map((meal,j)=>`<h3>${meal}</h3>`+
      db.menu.map((m,i)=>m.day===day && m.meal===j?`
        <div class="row item">${photo(dish(m.id))}<span class="grow">${safe(dish(m.id).name)} ${m.special?'✦':''}</span>
        <button onclick="editDish(${i})">Edit</button><button class="delete" onclick="removeDish(${i})">Delete</button></div>`:'').join('')).join('')
  }
  picker.onchange()
}
function removeDish(i) {
  if(!admin || !confirm('Remove this dish from this meal?')) return
  db.menu.splice(i,1)
  removeUnused()
  save('Dish removed')
}
function removeUnused() {
  db.dishes=db.dishes.filter(d=>db.menu.some(m=>m.id===d.id))
}
function popup(title,fields,submit) {
  dialog.innerHTML=`<h2>${title}</h2><form>${fields}
    <div class="row"><button>Save</button><button class="delete" type="button" onclick="dialog.close()">Cancel</button></div></form>`
  dialog.querySelector('form').onsubmit=event=>{
    event.preventDefault()
    if(admin) submit(event.target)
  }
  dialog.showModal()
}
function editDish(i) {
  if(!admin) return
  const m=db.menu[i] || {day,meal:0}
  const d=dish(m.id)
  popup(d?'Edit meal entry':'Add dish',`
    <label>Dish name<input name="food" required maxlength="70" value="${safe(d?.name||'')}"></label>
    <div class="row">${select('Day',days,days[m.day])}${select('Meal',meals,meals[m.meal])}</div>
    <label>Food type${select('Type',types,d?.type)}</label>
    <label>Description<textarea name="description" required maxlength="240">${safe(d?.description||'')}</textarea></label>
    <label>Image URL<input name="url" type="url" pattern="https://.+" placeholder="https://…" value="${d?.image.startsWith('https:')?safe(d.image):''}"></label>
    <label>Or choose a photo (under 500 KB)<input name="photo" type="file" accept="image/png,image/jpeg,image/webp"></label>
    <label><input type="checkbox" name="special" ${m.special?'checked':''}> Special</label>
    <small>Matching dish names share details and ratings across the week.</small>`,async f=>{
      const name=f.food.value.trim()
      const description=f.description.value.trim()
      if(!name||!description) return alert('Enter a name and description.')
      const file=f.photo.files[0]
      if(file && (file.size>500000 || !['image/jpeg','image/png','image/webp'].includes(file.type))) return alert('Use a JPG, PNG or WebP smaller than 500 KB.')
      const match=db.dishes.find(x=>x.name.toLowerCase()===name.toLowerCase())
      let image=f.url.value || match?.image || d?.image || 'images/bowl.svg'
      if(file) {
        const reader=new FileReader()
        image=await new Promise(resolve=>{
          reader.onload=()=>resolve(reader.result)
          reader.onerror=()=>resolve('')
          reader.readAsDataURL(file)
        })
        if(!image) return alert('Could not read this image.')
      }
      const id=match?.id ?? Date.now()
      const entry={id,day:days.indexOf(f.Day.value),meal:meals.indexOf(f.Meal.value),special:f.special.checked}
      if(db.menu.some((x,k)=>k!==i && x.id===id && x.day===entry.day && x.meal===entry.meal)) return alert('Already listed in this meal.')
      const details={name,description,type:f.Type.value,image}
      if(match) Object.assign(match,details)
      else db.dishes.push({id,...details,count:0,total:0})
      db.menu[i??db.menu.length]=entry
      day=entry.day
      removeUnused()
      save('Menu updated')
    })
}
function editPoll(i) {
  if(!admin) return
  const p=db.polls[i]
  popup(p?'Edit poll':'New poll',`
    <label>Question<input required name="question" maxlength="120" value="${safe(p?.question||'')}"></label>
    <label>Options, one per line<textarea required name="choices" maxlength="400">${safe(p?.options.join('\n')||'')}</textarea></label>`,f=>{
      const question=f.question.value.trim()
      const options=f.choices.value.split('\n').map(s=>s.trim()).filter(Boolean)
      if(!question || options.length<2 || new Set(options.map(o=>o.toLowerCase())).size!==options.length) return alert('Enter a question and at least two distinct choices.')
      if(p && p.votes.some(Boolean) && !confirm('Saving this poll will restart voting and clear its results. Continue?')) return
      const next={question,options,choice:null,votes:options.map(()=>0)}
      if(p) db.polls[i]=next
      else db.polls.unshift(next)
      save('Poll saved')
    })
}

// Hash navigation also supports the browser's Back button.
function render() {
  const pages={home,menu,ratings,community,admin:dashboard}
  const page=location.hash.slice(1)
  const current=Object.hasOwn(pages,page)?page:'home'
  document.querySelectorAll('header a').forEach(a=>a.classList.toggle('current',a.hash==='#'+current))
  pages[current]()
}
window.onhashchange=()=>{
  dialog.close()
  day=today
  render()
  window.scrollTo(0,0)
}
window.onstorage=event=>{
  if(event.key===key) {
    db=JSON.parse(event.newValue)||sampleData()
    dialog.close()
    render()
  }
}
render()
