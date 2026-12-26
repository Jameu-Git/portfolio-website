/* Turns the files in content/ into the finished page in public/.
     node build.js           the live site: anything left empty is simply not shown
     node build.js --draft   for previewing: empty details appear as coral reminders
   Uses only what comes with Node, so there is nothing to install. */
const fs = require('fs');
const path = require('path');

const root = __dirname;
const out = path.join(root, 'public');
const draft = process.argv.includes('--draft');
const notes = [];

/* ---------- reading and cleaning ---------- */
function read(name) {
  const file = path.join(root, 'content', name + '.json');
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    // Stopping here leaves the previous version of the live site in place.
    console.error(`content/${name}.json could not be read: ${error.message}`);
    process.exit(1);
  }
}
const clean = v => String(v ?? '').trim();
const esc = v => clean(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const rich = v => esc(v).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const list = v => (Array.isArray(v) ? v : []).map(clean).filter(Boolean);
const shown = data => (Array.isArray(data.items) ? data.items : []).filter(i => i && i.show !== false);
const hint = text => draft ? `<span class="todo">${text}</span>` : '';
const or = (value, text) => value || hint(text);

function safe(url) {
  const u = clean(url);
  if (!u || (/^https?:\/\/\S+$/i.test(u) && URL.canParse(u))) return u;
  notes.push(`Left out the link "${u}" because it is not a full https:// address`);
  return '';
}
const link = (url, label) => safe(url) && `<a href="${esc(url)}">${label}</a>`;
function upload(value, what) {
  const u = clean(value);
  if (!u) return '';
  if (/^\/uploads\/[^\\]+$/.test(u) && !u.includes('..') && fs.existsSync(path.join(root, decodeURI(u)))) return esc(encodeURI(decodeURI(u)));
  notes.push(`Left out ${what}: ${u} was not found in uploads`);
  return '';
}

/* ---------- the colour scheme chosen in the Colors form ---------- */
const schemes = JSON.parse(fs.readFileSync(path.join(root, 'src', 'schemes.json'), 'utf8'));
const wanted = clean(read('colors').scheme), scheme = schemes[wanted] ? wanted : Object.keys(schemes)[0];
if (wanted && wanted !== scheme) notes.push(`There is no colour scheme called "${wanted}", so ${scheme} was used`);
const colours = schemes[scheme];
/* A highlighted card is see-through, so the light around the cursor shows in it. Over the plain page it looks like the panel color. */
const parts = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), solid = .15;
colours.lift = `rgb(${parts(colours.panel).map((v, i) => Math.round(parts(colours.ground)[i] + (v - parts(colours.ground)[i]) / solid)).join(' ')} / ${solid})`;

/* ---------- pieces of the page ---------- */
const me = read('profile'), jobs = shown(read('experience')), all = shown(read('projects'));
const studies = shown(read('research')), schools = shown(read('education'));
/* the front page takes the projects switched on for it, or the first four if none are */
const picked = all.filter(p => p.front === true), work = picked.length ? picked : all.slice(0, 4);
const name = esc(me.name) || 'Portfolio', role = esc(me.role);

const photo = upload(me.photo, 'the photo') || (draft ? '/photo-placeholder.svg' : '');
const zoom = Math.min(2, Math.max(1, Number(me.zoom) || 1));
const portrait = photo && `<button class="pic" type="button" aria-label="Change how the portrait is drawn">
        <span class="soft">
          <img id="photo" src="${photo}" width="500" height="600" alt="Portrait of ${name}" data-zoom="${zoom}" style="transform:scale(${zoom})">
          <canvas id="drawing" width="500" height="600"></canvas>
        </span>
      </button>`;

const email = /^[^\s@"<>]+@[^\s@"<>]+\.[^\s@"<>]+$/.test(clean(me.email)) ? esc(me.email) : '';
const resume = upload(me.resume, 'the resume');

const icon = (name, path) => `<svg class="icon ${name}" viewBox="0 0 16 16" aria-hidden="true"><path d="${path}"/></svg>`;
const out45 = icon('out', 'M4 12l8-8M5.5 4H12v6.5'), right = icon('right', 'M2.5 8h11M9 3.5L13.5 8 9 12.5');
const github = icon('github', 'M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z');
const tab = 'target="_blank" rel="noopener"';
const linkedin = icon('linkedin', 'M0 1.146C0 .513.526 0 1.175 0h13.65C15.474 0 16 .513 16 1.146v13.708c0 .633-.526 1.146-1.175 1.146H1.175C.526 16 0 15.487 0 14.854zm4.943 12.248V6.169H2.542v7.225zm-1.2-8.212c.837 0 1.358-.554 1.358-1.248-.015-.709-.52-1.248-1.342-1.248S2.4 3.226 2.4 3.934c0 .694.521 1.248 1.327 1.248zm4.908 8.212V9.359c0-.216.016-.432.08-.586.173-.431.568-.878 1.232-.878.869 0 1.216.662 1.216 1.634v3.865h2.401V9.25c0-2.22-1.184-3.252-2.764-3.252-1.274 0-1.845.7-2.165 1.193v.025h-.016l.016-.025V6.169h-2.4c.03.678 0 7.225 0 7.225z');
const envelope = icon('envelope', 'M.05 3.555A2 2 0 0 1 2 2h12a2 2 0 0 1 1.95 1.555L8 8.414zM0 4.697v7.104l5.803-3.558zM6.761 8.83l-6.57 4.027A2 2 0 0 0 2 14h12a2 2 0 0 0 1.808-1.144l-6.57-4.027L8 9.586zm3.436-.586L16 11.801V4.697z');
/* Resume stays a word, because recruiters look for it and no icon says it clearly */
const mark = (url, label, picture, more = '') => url ? `<a class="mark" href="${esc(url)}" title="${label}"${more}>${picture}<span class="hide">${label}</span></a>` : hint(label);
const links = [
  mark(safe(me.github), 'GitHub', github, ' ' + tab),
  mark(safe(me.linkedin), 'LinkedIn', linkedin, ' ' + tab),
  mark(email && 'mailto:' + clean(me.email), 'Email', envelope),
  resume ? `<a class="word" href="${resume}" ${tab}>Resume${out45}</a>` : hint('Resume')
].filter(Boolean).join('\n      ');
/* a name that opens the project; the whole card around it becomes clickable */
const opens = (title, url) => safe(url) ? `<a class="open" href="${esc(url)}" ${tab}>${title}${out45}</a>` : title;
const pills = tools => list(tools).length ? `<ul class="pills">${list(tools).map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : hint('Tools used');
const para = html => html.split(/\n\s*\n/).filter(Boolean).map(p => `<p>${p}</p>`).join('\n            ');

const job = j => `<li class="entry">
          <span>${or(esc(j.dates), 'Dates')}</span>
          <div>
            <h3>${or([esc(j.title), esc(j.place)].filter(Boolean).join(', '), 'Job title, and where')}</h3>
            ${para(or(rich(j.text), 'What you did there'))}
            ${pills(j.tools)}
          </div>
        </li>`;

const tile = p => {
  const src = upload(p.image, `the picture for ${clean(p.title)}`);
  if (src) return `<img src="${src}" width="132" height="84" alt="" loading="lazy">`;
  const letters = clean(p.title).split(/\s+/).slice(0, 2).map(w => [...w][0] || '').join('').toUpperCase();
  return `<svg viewBox="0 0 132 84" aria-hidden="true"><text x="66" y="55" text-anchor="middle">${esc(letters) || '+'}</text></svg>`;
};
const project = p => `<li class="entry">
          ${tile(p)}
          <div>
            <h3>${or(opens(esc(p.title), p.link), 'Project name')}${p.building ? ' <span class="now">Building now</span>' : ''}</h3>
            ${p.group ? '<p class="context">Group project</p>' : ''}
            ${para(or(rich(p.text) || esc(p.line), 'The problem it solves, what you did, and how it turned out'))}
            ${pills(p.tools)}
          </div>
        </li>`;

const study = r => `<li class="entry">
          <span>${or(esc(r.dates), 'Dates')}</span>
          <div>
            <h3>${or(opens(esc(r.title), r.link), 'Title of the thesis or paper')}</h3>
            ${esc(r.context) ? `<p class="context">${esc(r.context)}</p>` : hint('What kind of work it was, and who with')}
            ${para(or(rich(r.text), 'The question, what you did, and what you found'))}
            ${pills(r.tools)}
          </div>
        </li>`;

const school = s => `<li class="entry">
          <span>${or(esc(s.dates), 'Years')}</span>
          <div>
            <h3>${[or(esc(s.title), 'Degree or certificate'), or(esc(s.place), 'University, college or school')].filter(Boolean).join(', ')}</h3>
            ${para(rich(s.text))}
          </div>
        </li>`;

/* an empty list hides its section on the live site and shows one blank entry in a draft */
const section = (id, title, items, make, after = '') => {
  const rows = items.length ? items : draft ? [{}] : [];
  return rows.length ? `<section id="${id}">
      <h2>${title}</h2>
      <ol>
        ${rows.map(make).join('\n        ')}
      </ol>${after}
    </section>` : '';
};
const experience = section('experience', 'Experience', jobs, job);
const more = all.length > work.length ? `\n      <p class="more"><a href="/projects/"><span class="words">${esc(read('projects').more) || 'View Full Project Archive'}</span>${right}</a></p>` : '';
const projects = section('projects', 'Projects', work, project, more);
const research = section('research', 'Research', studies, study);
const education = section('education', 'Education', schools, school);

const about = clean(me.about).split(/\n\s*\n/).map(rich).filter(Boolean).map(p => `<p>${p}</p>`);
if (about.length < 3 && draft) about.push(`<p>${hint(about.length < 2 ? 'What you have been building or studying lately' : 'One true and slightly odd detail about you')}</p>`);

const nav = [['about', 'About', 1], ['experience', 'Experience', experience], ['projects', 'Projects', projects], ['research', 'Research', research], ['education', 'Education', education], ['contact', 'Contact', 1]]
  .filter(n => n[2]).map((n, i) => `<a href="#${n[0]}"${i ? '' : ' aria-current="true"'}>${n[1]}</a>`).join('\n      ');

const contact = [rich(me.contact), email ? `The quickest way to reach me is <a href="mailto:${email}">${email}</a>.` : draft ? `The quickest way to reach me is ${hint('your email address')}.` : ''].filter(Boolean).join(' ');

/* Vercel provides the site's address while building, which link previews need */
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const share = upload(me.share, 'the picture for shared links'), preview = share || upload(me.photo, 'the photo');
const social = at => host ? `<link rel="canonical" href="https://${esc(host)}${at}">
<meta property="og:url" content="https://${esc(host)}${at}">${preview ? `\n<meta property="og:image" content="https://${esc(host)}${preview}">` : ''}${share ? `\n<meta property="og:image:alt" content="${name}, portfolio">\n<meta name="twitter:card" content="summary_large_image">` : ''}` : '';

/* ---------- the All projects page ---------- */
const year = p => parseInt(p.year, 10) || 0;
const oneLine = p => clean(p.line) || clean(p.text).replace(/\*\*/g, '').split(/(?<=[.!?])\s/)[0];
const place = (url, title) => {
  const u = safe(url);
  if (!u) return '';
  const host = new URL(u).hostname.replace(/^www\./, ''), onGitHub = host === 'github.com';
  return `<a href="${esc(u)}" ${tab}>${onGitHub ? 'GitHub' : esc(host)}<span class="hide"> link for ${esc(title)}</span>${onGitHub ? github : out45}</a>`;
};
const row = p => `<tr>
          <td class="year">${esc(p.year)}</td>
          <th scope="row">${esc(p.title)}${p.building ? ' <span class="now">Building now</span>' : ''}${p.group ? '<span class="context">Group project</span>' : ''}</th>
          <td class="what">${esc(oneLine(p))}</td>
          <td class="built">${list(p.tools).length ? pills(p.tools) : ''}</td>
          <td class="go">${place(p.link, p.title)}${place(p.link2, p.title)}</td>
        </tr>`;
const rows = [...all].sort((a, b) => year(b) - year(a)).map(row).join('\n        ');

/* ---------- write everything ---------- */
const slots = {
  ground: colours.ground,
  title: [name, role.split(',')[0].toLowerCase()].filter(Boolean).join(', '), summary: esc(me.summary), social: social('/'), portrait, name, role, nav, contact, experience, projects, research, education,
  tagline: me.tagline || draft ? `<p class="tagline">${or(esc(me.tagline), 'One line about what you do')}</p>` : '',
  caption: photo && '<p class="cap" id="cap">How people see me</p>',
  links: links && `<p class="links">\n      ${links}\n    </p>`,
  about: about.join('\n      '),
  aside: photo && '<p class="aside">The portrait is redrawn in your browser from a single picture as you scroll. You can click it too.</p>'
};
const fill = (file, values) => fs.readFileSync(path.join(root, 'src', file), 'utf8')
  .replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (!(key in values)) throw new Error(`${file} asks for "${key}", which build.js does not provide`);
    return values[key];
  })
  .replace(/^[ \t]*\n/gm, '');
const page = fill('page.html', slots);
const archive = all.length && fill('projects.html', { ground: colours.ground, name, rows, title: `All Projects, ${name}`, summary: `Every project by ${name}, newest first.`, social: social('/projects/') });

fs.mkdirSync(out, { recursive: true });
for (const old of fs.readdirSync(out)) fs.rmSync(path.join(out, old), { recursive: true, force: true });
fs.writeFileSync(path.join(out, 'style.css'), `:root {\n${Object.entries(colours).map(([k, v]) => `  --${k}: ${v};`).join('\n')}\n}\n\n` + fs.readFileSync(path.join(root, 'src', 'style.css'), 'utf8'));
fs.writeFileSync(path.join(out, 'icon.svg'), fill('icon.svg', colours));
for (const file of ['script.js', 'glow.js', 'more.js', ...(draft ? ['photo-placeholder.svg'] : [])]) fs.copyFileSync(path.join(root, 'src', file), path.join(out, file));
if (fs.existsSync(path.join(root, 'uploads'))) fs.cpSync(path.join(root, 'uploads'), path.join(out, 'uploads'), { recursive: true, filter: f => path.basename(f) !== '.gitkeep' });
fs.writeFileSync(path.join(out, 'index.html'), page);
if (archive) {
  fs.mkdirSync(path.join(out, 'projects'));
  fs.writeFileSync(path.join(out, 'projects', 'index.html'), archive);
}

console.log(`Built the ${draft ? 'draft' : 'live'} site: ${jobs.length} experience, ${all.length} project${all.length === 1 ? '' : 's'} (${work.length} on the front page), ${studies.length} research, ${schools.length} education, in ${scheme}.`);
[...new Set(notes)].forEach(n => console.log('Note: ' + n));
