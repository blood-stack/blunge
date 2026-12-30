// Prepare a local copy only. Never write to the production checkout.
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const source = '../bloodstack/'
const stage = 'output/site/'
const site = 'plans/prototype/'
const inventory = 'plans/prototype-checks/inventory.test.mjs'
const read = file => readFileSync(source+file,'utf8')
const write = (file,data) => writeFileSync(stage+file,data)
const config = JSON.parse(read('vercel.json'))
assert.equal(config.outputDirectory+'/',site)
assert.ok(!config.redirects.some(x=>x.source==='/blunge'), 'Review existing Blunge mount')
config.redirects.push({source:'/blunge',destination:'/blunge/',permanent:false})
const section = `<section class="project" id="blunge" tabindex="-1" data-game>
  <div class="rail"><div class="edition">29 / Game / WebGL2</div><h2 class="lowercase"><a href="#blunge">blunge</a></h2><p>A 3D physics arena game where you lunge through plasma fire with a blade to shatter armed constructs, running a pure Blood simulation in WebAssembly on PC and mobile browsers.</p><a class="source" href="https://github.com/blood-stack/blunge">blunge on GitHub</a> <a class="to-index" href="#toc">↑ Index</a></div>
  <div class="body">
    <p class="try mouse">Move with WASD. <span>Hold and release to lunge. Right-click to parry.</span></p>
    <p class="try touch">Drag to aim. <span>Hold Lunge to charge the blade.</span></p>
    <button type="button" class="play" hidden><img src="blunge.png" alt="" width="1280" height="720" loading="lazy"><span>Play blunge</span></button>
    <iframe title="blunge momentum blade arena" hidden allow="autoplay; gyroscope"></iframe>
    <div class="controls"><button type="button" hidden>Close game</button><a href="/blunge/" target="_blank" rel="noopener">Open in a new tab</a></div>
  </div>
</section>`
const page = read(site+'index.html')
assert.equal(page.match(/<section class="project"/g)?.length,28,'Review changed catalog before mounting')
const item = '    <li><a target="_self" href="#blunge"><b>blunge</b><span>Blade arena</span></a></li>'
const catalog = page.replaceAll('28 projects','29 projects')
  .replace(/(    <li>.*href="#bmoi".*<\/li>)/,'$1\n'+item)
  .replace('</main>',section+'\n</main>')
assert.ok(catalog.includes(item))
mkdirSync(stage+'plans/prototype-checks',{recursive:true})
cpSync(source+site,stage+site,{recursive:true})
mkdirSync(stage+site+'blunge',{recursive:true})
cpSync('dist/index.html',stage+site+'blunge/index.html')
cpSync('bench/desktop.png',stage+site+'blunge.png')
write(site+'index.html',catalog)
write('vercel.json',JSON.stringify(config,null,2)+'\n')
write(inventory,read(inventory).replace("'booker', 'bmoi'","'booker', 'bmoi', 'blunge'"))
console.log((process.env.CLI_PLAIN?'':'📦 ')+'Staged local site in '+stage)
write(site+'catalog.css',read(site+'catalog.css').replaceAll('#bullet ',':is(#bullet, #blunge) '))
const guide = read('README.md').replaceAll('28 projects','29 projects').replace('01–28','01–29')
  .replace(/(\| \[bmoi\].*)/,'$1\n| [blunge](https://github.com/blood-stack/blunge) | Charge a blade, parry plasma, and shatter constructs across five waves. |')
  .replace('Brightwick and Bullet run','Blunge, Brightwick and Bullet run')
  .replace('**Play brightwick** or **Play bullet**','**Play brightwick**, **Play bullet** or **Play blunge**')
  .replace('Both need WebGL2','All three need WebGL2').replace('opening the other','opening another')
  .replace('Blink, Brightwick and Bullet open','Blink, Blunge, Brightwick and Bullet open')
write('README.md',guide)
