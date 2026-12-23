// Ervaringen: goedgekeurde reviews + formulier om er een achter te laten.
import { init, editButton, reveal, setMeta, reviewCard } from '../site.js';
import { getReviews, sendReview, esc } from '../api.js';
import { LOTUS_MARK } from '../icons.js';

const s = await init('reviews');
const r = s.reviews;
const seo = s.seo.pages.reviews || {};
setMeta({ title: seo.title, description: seo.description, image: s.seo.image });

const reviews = await getReviews();
const services = (s.services?.items || []).map((it) => it.title).filter(Boolean);
const scored = reviews.filter((x) => x.rating);
const avg = scored.length ? scored.reduce((a, x) => a + x.rating, 0) / scored.length : 0;

const main = document.getElementById('main');
main.classList.remove('loading');
main.innerHTML = `
<section class="page-head">
  <p class="eyebrow">Reviews</p>
  <h1>${esc(r.title)}</h1>
  <p>${esc(r.intro)}</p>
  ${scored.length >= 3 ? `<p class="review-avg"><span class="stars" aria-hidden="true">★★★★★</span> ${avg.toFixed(1).replace('.', ',')} van 5 · ${scored.length} beoordelingen</p>` : ''}
  <div class="divider">${LOTUS_MARK}</div>
</section>
<section style="padding-top:0">
  <div class="wrap">
    ${reviews.length
      ? `<div class="reviews">${reviews.map(reviewCard).join('')}</div>`
      : `<p class="center muted">${esc(r.empty)}</p>`}
    <p class="center" style="margin-top:32px"><a class="btn btn-ghost" href="#schrijf">Schrijf een review</a></p>
  </div>
</section>
<section class="alt" id="schrijf">
  <div class="narrow">
    <form class="form reveal" id="review-form" novalidate>
      <h2>${esc(r.formTitle)}</h2>
      <p class="muted">${esc(r.formIntro)}</p>
      <p class="hp"><label>Niet invullen <input name="bot-field" tabindex="-1" autocomplete="off"></label></p>
      <fieldset class="field">
        <legend>Hoeveel sterren geef je?</legend>
        <div class="star-input">
          ${[5, 4, 3, 2, 1].map((n) => `<input type="radio" id="st${n}" name="sterren" value="${n}"><label for="st${n}" title="${n} ${n === 1 ? 'ster' : 'sterren'}"><span class="sr">${n} ${n === 1 ? 'ster' : 'sterren'}</span>★</label>`).join('')}
        </div>
      </fieldset>
      <div class="row2">
        <div class="field"><label for="r-naam">Je naam *</label><input id="r-naam" name="naam" autocomplete="given-name" maxlength="80" required placeholder="Bijv. Sanne of Sanne V."></div>
        <div class="field"><label for="r-plaats">Woonplaats</label><input id="r-plaats" name="woonplaats" autocomplete="address-level2" maxlength="80"></div>
      </div>
      ${services.length ? `<div class="field"><label for="r-aanbod">Waarvoor kwam je?</label><select id="r-aanbod" name="aanbod"><option value="">Kies (mag leeg)</option>${services.map((t) => `<option>${esc(t)}</option>`).join('')}</select></div>` : ''}
      <div class="field"><label for="r-tekst">Jouw ervaring *</label><textarea id="r-tekst" name="ervaring" required minlength="10" maxlength="3000" placeholder="Hoe was het? Wat heeft het je gebracht?"></textarea></div>
      <label class="check"><input type="checkbox" name="akkoord" required> <span>Ik vind het goed dat mijn review met mijn naam (en woonplaats) op deze website wordt geplaatst (<a href="/privacy">privacy</a>).</span></label>
      <button class="btn" type="submit" style="width:100%">Verstuur review</button>
      <div class="form-msg" role="status" aria-live="polite"></div>
    </form>
  </div>
</section>`;

const form = document.getElementById('review-form');
const msg = form.querySelector('.form-msg');
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  msg.className = 'form-msg';
  if (form['bot-field'].value) return;
  const tekst = form.ervaring.value.trim();
  if (!form.checkValidity() || tekst.length < 10) {
    msg.className = 'form-msg err';
    msg.textContent = 'Vul je naam en je ervaring in (minimaal een paar woorden) en vink het akkoord aan.';
    form.querySelector(':invalid')?.focus();
    return;
  }
  const btn = form.querySelector('button');
  btn.disabled = true; btn.textContent = 'Versturen…';
  const fd = new FormData(form);
  const rating = Number(fd.get('sterren')) || null;
  const data = { naam: fd.get('naam').trim(), woonplaats: (fd.get('woonplaats') || '').trim(), aanbod: fd.get('aanbod') || '', sterren: rating ? String(rating) : '', ervaring: tekst };
  try {
    await sendReview({ name: data.naam, place: data.woonplaats || null, service: data.aanbod || null, rating, message: tekst });
    // E-mailmelding voor Cindy via Netlify Forms (mag mislukken)
    fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ 'form-name': 'review', ...data }).toString() }).catch(() => {});
    form.reset();
    msg.className = 'form-msg ok';
    msg.textContent = r.thankYou;
    btn.textContent = 'Verzonden ✓';
  } catch (err) {
    console.error(err);
    msg.className = 'form-msg err';
    msg.textContent = 'Het versturen lukte helaas niet. Probeer het later nog eens, of stuur je ervaring via WhatsApp.';
    btn.disabled = false; btn.textContent = 'Verstuur review';
  }
});

reveal();
editButton('/admin/#/reviews', 'Reviews beheren');
