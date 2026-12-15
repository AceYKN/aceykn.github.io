const scene = document.querySelector('.scene')
const shuffle = document.querySelector('#shuffle')
const filters = document.querySelector('#filters')
const cards = [...document.querySelectorAll('article')]
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const ease = 'cubic-bezier(.2,.8,.2,1)'
let current = 0
try { current = Number(sessionStorage.getItem('photo')) } catch {}

function palette(img) {
  const canvas = document.createElement('canvas')
  canvas.width = 12
  canvas.height = 4
  const ctx = canvas.getContext('2d')
  ctx.drawImage(img, 0, 0, 12, 4)
  const pixels = ctx.getImageData(0,0,12,4).data
  let best = -1
  let tone
  for (let i=0; i<pixels.length; i+=4) {
    const rgb = pixels.slice(i,i+3)
    const score = Math.max(...rgb)-Math.min(...rgb)-Math.abs(128-(rgb[0]+rgb[1]+rgb[2])/3)*.8
    if (score > best) {
      best = score
      tone = 'rgb('+rgb.join(',')+')'
    }
  }
  if (tone) document.documentElement.style.setProperty('--tone',tone)
}

async function changePhoto(event) {
  if (shuffle.disabled) return
  shuffle.disabled = true
  const next = current ? (current + Math.floor(Math.random()*29))%30+1 : Math.floor(Math.random()*30)+1
  const number = String(next).padStart(2,'0')
  const img = new Image()
  img.alt = ''
  img.src = 'photos/'+number+'.webp'
  try {
    await img.decode()
    const old = scene.firstElementChild
    const layer = document.createElement('div')
    layer.className = 'landscape'
    layer.style.backgroundImage = 'url("'+img.src+'")'
    layer.append(img)
    scene.append(layer)
    current = next
    try { sessionStorage.setItem('photo',next) } catch {}
    shuffle.hidden = false
    try { palette(img) } catch {}
    if (!reduced.matches && img.animate) {
      const button = shuffle.getBoundingClientRect()
      const x = event?.clientX || button.x+button.width/2
      const y = event?.clientY || button.y+button.height/2
      const radius = Math.hypot(innerWidth,innerHeight)
      const frames = event ? [
        {clipPath:`circle(0px at ${x}px ${y}px)`},
        {clipPath:`circle(${radius}px at ${x}px ${y}px)`}
      ] : [{opacity:0, transform:'scale(1.035)'},{opacity:1, transform:'scale(1)'}]
      await layer.animate(frames,{duration:1050,easing:ease}).finished
    }
    old.remove()
  } catch {
    shuffle.hidden = false
  } finally {
    shuffle.disabled = false
  }
}
changePhoto()
shuffle.onclick = changePhoto
const header = document.documentElement
header.onpointermove = e => {
  if (reduced.matches || e.pointerType !== 'mouse') return
  const r = {width:innerWidth,height:innerHeight,top:0}
  scene.style.setProperty('--x',(0.5-e.clientX/r.width)*2+'%')
  scene.style.setProperty('--y',(0.5-(e.clientY-r.top)/r.height)*4+'%')
}
header.onpointerleave = () => scene.removeAttribute('style')
cards.forEach(card => {
  card.onpointermove = e => {
    if (reduced.matches) return
    const r = card.getBoundingClientRect()
    card.style.setProperty('--mx',e.clientX-r.x+'px')
    card.style.setProperty('--my',e.clientY-r.y+'px')
  }
})
filters.hidden = false
Array.from(filters.children).forEach((button,index) => {
  button.onclick = () => {
    if (button.getAttribute('aria-pressed') === 'true') return
    const before = cards.map(card => card.getBoundingClientRect())
    filters.querySelector('[aria-pressed=true]').setAttribute('aria-pressed','false')
    button.setAttribute('aria-pressed','true')
    filters.style.setProperty('--offset',index*100+'%')
    cards.forEach(card => {
      card.hidden = index !== 0 && card.dataset.group !== button.textContent
    })
    let count = 0
    cards.forEach((card,i) => {
      if (card.hidden) return
      count++
      if (reduced.matches || !card.animate) return
      card.getAnimations().forEach(a => a.cancel())
      const r = card.getBoundingClientRect()
      const x = before[i].width ? before[i].x-r.x : 0
      const y = before[i].width ? before[i].y-r.y : 14
      card.animate([
        {transform:'translate('+x+'px,'+y+'px)',opacity:before[i].width ? .65 : 0},
        {transform:'none',opacity:1}
      ],{duration:440,delay:count*18,easing:ease,fill:'backwards'})
    })
    document.querySelector('small').textContent = count
  }
})
