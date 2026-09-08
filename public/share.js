(function () {
  'use strict';

  var SITE_URL = 'https://letter.rebuild.net';
  var STORAGE_KEY = 'rebuild-share-sent-v1';

  var BANDS = [
    { id: 'personal', label: 'Start with the people who know you', sub: 'The letter travels furthest through someone who already trusts you.', color: '#BF6E36' },
    { id: 'public', label: 'The public sector', sub: 'The letter asks institutions for resources, adoption and backing.', color: '#AC1D24' },
    { id: 'research', label: 'Research and capital', sub: 'The people who can turn the argument into work and into funding.', color: '#669E67' }
  ];

  var RECIPIENTS = [
    {
      id: 'mother', label: 'Your mother', band: 'personal', lever: 'SHARE',
      headline: 'She won\'t read it as policy — she\'ll read it as something you\'re part of.',
      arguments: [
        { number: '01', label: 'TRUST', text: 'The letter travels furthest through people who already trust you. Family is where that starts.' },
        { number: '02', label: 'REACH', text: 'She\'ll tell her friends. Word of mouth through personal networks is how movements grow beyond the usual circles.' },
        { number: '03', label: 'STAKE', text: 'The platforms her grandchildren grow up on are shaped by the choices made now. This is personal.' }
      ],
      subject: 'Will you sign something for me?',
      message: 'Hi [Mum],\n\nI recently met a bunch of great new friends, and we are building a really cool project. We wrote a letter about the social platforms everyone uses every day. You know the ones that keep us scrolling, split people into camps and are hard on kids. It says Europe should build better ones, because legislation is not enough by itself.\n\nWe are working to get as many people as possible to sign this, so it becomes a collective commitment, and what better place to start than with you, [Mum]. And tell [Dad] and your friends to sign it too.\n\nIt\'s here: letter.rebuild.net\n\nHugs,\n[your name]',
      tip: 'Swap this: the one thing she has actually said to you about phones, the news or her grandchildren.',
      shareText: 'I signed the Rebuild Letter because social media can be better than what we have today. My mum signed it too. letter.rebuild.net'
    },
    {
      id: 'journalist', label: 'A journalist', band: 'personal', lever: 'AMPLIFY',
      headline: 'The story is the real ask — the signature is a bonus.',
      arguments: [
        { number: '01', label: 'NARRATIVE', text: 'Journalists shape public understanding. A story about European platform-building reaches more people than a hundred signatures.' },
        { number: '02', label: 'MOVEMENT', text: 'Nearly 600 European social platforms have been mapped. That\'s a story most newsrooms haven\'t covered.' },
        { number: '03', label: 'ANGLE', text: 'Children and schools, sovereignty, the money — every beat has an angle into this.' }
      ],
      subject: 'Not a pitch — though I think there\'s a story in it',
      message: 'Hi [name of journalist],\n\nI hope you are well. This is not a pitch, though I think there\'s a story in it. I have become part of a new movement that has gathered nearly 600 European social platforms, on a mission to rebuild the way our social lives work online.\n\nWe have written a letter, stating how Europe can build better social platforms, and we are working to get as many people as possible to sign it, so it becomes a collective commitment. I am hoping you will take a minute to sign at letter.rebuild.net, and also spread it in your network. If you\'d rather report it, write to team@rebuild.net to get hold of Margrethe Vestager or Thomas Madsen-Mygdal, who are behind the initiative.\n\nAll the best,\n[your name]',
      tip: 'Swap this: the angle that fits their beat — children and schools, sovereignty, or the money.',
      shareText: 'Nearly 600 European social platforms are already being built. The Rebuild Letter makes the case for why that matters. letter.rebuild.net'
    },
    {
      id: 'workplace', label: 'My workplace', band: 'personal', lever: 'ADOPT',
      headline: 'Your organisation depends on social infrastructure it doesn\'t control.',
      arguments: [
        { number: '01', label: 'INFRASTRUCTURE', text: 'The places organisations communicate, recruit, organise communities and reach people increasingly function as infrastructure.' },
        { number: '02', label: 'ADOPTION', text: 'The shift only happens when companies and public organisations nurture and adopt European platforms.' },
        { number: '03', label: 'DEMAND', text: 'Hundreds of European platforms already exist. Choosing them creates the demand required for the ecosystem to mature.' }
      ],
      subject: 'The Rebuild Letter — what our organisation uses matters',
      message: 'Hi [name],\n\nI wanted to share something I\'ve signed and believe in: the Rebuild Letter. It\'s a call for Europe to build better social platforms — the places where we communicate, organise and do business every day.\n\nThe argument that resonates with me professionally: the platforms our organisation depends on for communication, recruiting and community are infrastructure we don\'t control. Every European company and institution that adopts European alternatives creates the demand this ecosystem needs to mature.\n\nIt\'s a two-minute read and sign at letter.rebuild.net. I\'d love for [our company] to be part of this — even starting with one team trying one European tool.\n\nBest,\n[your name]',
      tip: 'Swap this: name the specific platform or tool your workplace uses that could be replaced.',
      shareText: 'Social platforms have become critical infrastructure. Organisations can help change the system simply through what they choose to use. I signed the Rebuild Letter, here\'s why.'
    },
    {
      id: 'mayor', label: 'Your local mayor', band: 'public', lever: 'PILOT',
      headline: 'A city pilot is the most concrete thing the letter asks for.',
      arguments: [
        { number: '01', label: 'PRECEDENT', text: 'Cities already build shared infrastructure for citizens — roads, libraries, transit. Digital infrastructure belongs in that category.' },
        { number: '02', label: 'SCALE', text: 'A platform for a neighbourhood or a city is exactly the kind of local, public-interest tool the letter envisions.' },
        { number: '03', label: 'SPEED', text: 'The one public office that can act alone and fast, without waiting for national or EU-level policy.' }
      ],
      subject: 'The Rebuild Letter — digital infrastructure for the city',
      message: 'Dear Mayor [Name],\n\nYour city already knows what it means to build shared infrastructure for citizens — roads, libraries, public transit. The Rebuild Letter, signed in Copenhagen this March by 200 people working on European social platforms, makes the case that digital infrastructure belongs in that same category: not a private product, but the space where communities organize, connect, and govern themselves.\n\nRight now, that space is owned elsewhere, optimized for engagement rather than for the wellbeing of the people who use it — including our children. The letter calls for a different model: platforms built at every scale, including the scale of a neighbourhood or a city, designed for belonging rather than just reach.\n\nI\'m writing because [your city] could be a genuine testbed for this — a place where a local, public-interest platform is piloted, resourced, or simply publicly backed. The letter is at letter.rebuild.net, and I\'d welcome the chance to walk you through it and discuss what a first step might look like for the city.\n\nSincerely,\n[Your name]',
      tip: 'Swap this: a specific local service or community that would use it. Vague pilots never get scheduled.',
      shareText: 'Europe has spent years regulating social platforms. The Rebuild Letter makes the case that the next challenge is building and supporting alternatives.'
    },
    {
      id: 'pm-office', label: 'PM\'s permanent secretary', band: 'public', lever: 'ENABLE',
      headline: 'Regulation was step one. Building is step two.',
      arguments: [
        { number: '01', label: 'SOVEREIGNTY', text: 'Who owns and governs the platforms citizens depend on is a question of national and European strategic interest.' },
        { number: '02', label: 'REGULATION', text: 'Rules can constrain existing platforms. They cannot create the alternatives society still needs.' },
        { number: '03', label: 'PUBLIC POWER', text: 'Governments, universities, public programmes and national innovation funds can direct resources and procurement toward European platforms.' }
      ],
      subject: 'The Rebuild Letter — digital sovereignty after regulation',
      message: 'Dear [Name],\n\nI\'m forwarding the Rebuild Letter, signed by 200 people at a Copenhagen gathering this March, because it speaks directly to a question of national and European strategic interest: who owns and governs the platforms our citizens depend on to communicate, organize, and participate in democratic life.\n\nThe letter argues that after a decade of necessary regulation, the next phase has to be building — mobilizing public and private resources toward European alternatives, and treating this as core digital sovereignty and industrial policy, not a niche tech issue.\n\nIt can be read in full at letter.rebuild.net. I believe this deserves a place on the government\'s digital and industrial agenda, and I\'d welcome the opportunity to brief your office on the letter and the coalition behind it, and to discuss what government backing — political, regulatory, or financial — could look like.\n\nRespectfully,\n[Your name]',
      tip: 'Swap this: the government priority it attaches to — sovereignty, competitiveness, or child safety.',
      shareText: 'Europe has spent years regulating social platforms. The Rebuild Letter makes the case that the next challenge is building and supporting alternatives.'
    },
    {
      id: 'culture-ministry', label: 'Ministry of Culture', band: 'public', lever: 'FUND',
      headline: 'Social platforms are cultural infrastructure — and this ministry holds the levers.',
      arguments: [
        { number: '01', label: 'CULTURE', text: 'Social platforms are where creativity, community and national culture increasingly live — cultural infrastructure by another name.' },
        { number: '02', label: 'CHILDREN', text: 'The letter explicitly addresses child safety and wellbeing online — territory this ministry owns.' },
        { number: '03', label: 'LEVERS', text: 'Cultural funding, media literacy programmes, support for creative and civic communities online — real tools, already in hand.' }
      ],
      subject: 'The Rebuild Letter — social platforms as cultural infrastructure',
      message: 'Dear [Name],\n\nI want to bring the Rebuild Letter to your attention. Signed by 200 people gathered in Copenhagen this March, it argues that social platforms are cultural infrastructure — the spaces where creativity, community, and national culture increasingly live — and that this infrastructure currently sits outside European hands, shaped by commercial incentives rather than cultural or democratic ones.\n\nIt also speaks directly to child safety and wellbeing online, framing protection not as a constraint on platforms but as something well-designed platforms should build in from the start.\n\nThe letter is at letter.rebuild.net. Your Ministry has real levers here — cultural funding, media literacy programmes, support for creative and civic communities online. I\'d like to discuss how the Ministry could back this effort, whether through funding, endorsement, or integrating these principles into existing cultural-digital programmes.\n\nSincerely,\n[Your name]',
      tip: 'Swap this: an existing ministry programme this could attach to.',
      shareText: 'Social platforms are cultural infrastructure. The Rebuild Letter argues that Europe needs to build them, not just regulate them.'
    },
    {
      id: 'innovation-fund', label: 'Innovation fund', band: 'public', lever: 'FUND',
      headline: 'A European growth industry going unbuilt.',
      arguments: [
        { number: '01', label: 'CATEGORY', text: 'European social platforms represent a major growth industry currently going unbuilt.' },
        { number: '02', label: 'PORTFOLIO', text: 'Not one national champion — a rich, diverse ecosystem of startups, cooperatives, open-source projects. A portfolio thesis, not a single bet.' },
        { number: '03', label: 'TIMING', text: 'Regulation (DSA, DMA) has reshaped the competitive terrain. The capital to build on it needs to come now.' }
      ],
      subject: 'The Rebuild Letter — a European growth industry going unbuilt',
      message: 'Dear [Name],\n\nThe Rebuild Letter — signed by 200 people in Copenhagen this March — makes an argument I think will resonate with your mandate directly: that European social platforms represent a major growth industry currently going unbuilt, and that the capital to build it needs to come from Europe itself.\n\nThis isn\'t a call for one national champion. It\'s a call to fund a rich, diverse ecosystem — startups, cooperatives, open-source projects — building platforms at every scale, from neighbourhood tools to pan-European infrastructure. That\'s a portfolio thesis, not a single bet, and it\'s one your fund is well positioned to lead on.\n\nThe full letter is at letter.rebuild.net. I\'d like to share it with you and discuss what it would take to get a dedicated allocation or call for proposals moving. Could we set up time in the coming weeks?\n\nBest,\n[Your name]',
      tip: 'Swap this: two companies already building in Europe that fit their mandate.',
      shareText: 'European social platforms are an open, underfunded category. The Rebuild Letter argues it\'s time for capital to move.'
    },
    {
      id: 'tech-faculty', label: 'Technical dept. head', band: 'research', lever: 'RESEARCH',
      headline: 'This is an engineering agenda, not only a policy one.',
      arguments: [
        { number: '01', label: 'ENGINEERING', text: 'Rebuilding social infrastructure is a serious research challenge — spanning distributed systems, trust and safety design, and human-centred computing.' },
        { number: '02', label: 'TALENT', text: 'Universities have the talent and the research agenda to define what "platforms that put people first" look like in practice.' },
        { number: '03', label: 'PIPELINE', text: 'A research stream, a student project pipeline, a formal collaboration — concrete ways to contribute to a growth industry.' }
      ],
      subject: 'The Rebuild Letter — an engineering agenda, not only a policy one',
      message: 'Dear Professor [Name],\n\nThe Rebuild Letter, from the March 2026 Copenhagen gathering of 200 people committed to European social platforms, makes a direct claim on institutions like ours: that rebuilding this infrastructure is a serious engineering and research challenge, not just a policy one — spanning distributed systems, trust and safety design, and human-centred computing.\n\nOur department has the talent and the research agenda to help define what "platforms that put people first" actually look like in practice — from architecture to interface. The letter calls on universities to direct research capacity toward this as a growth industry for Europe, not a side project.\n\nIt is at letter.rebuild.net. I\'d like to explore what this could mean concretely for us: a research stream, a student project pipeline, or a formal collaboration with the Rebuild initiative. Could we find twenty minutes to discuss?\n\nBest regards,\n[Your name]',
      tip: 'Swap this: a research group or course this maps onto.',
      shareText: 'Rebuilding social infrastructure is a serious engineering challenge. The Rebuild Letter argues it needs university research, not just policy.'
    },
    {
      id: 'investor', label: 'An investor', band: 'research', lever: 'FUND',
      headline: 'A new European social-platform industry is already being built.',
      arguments: [
        { number: '01', label: 'EXISTENCE', text: 'Hundreds of European social platforms have already been identified.' },
        { number: '02', label: 'ECOSYSTEM', text: 'The challenge is not starting from zero. It is connecting builders, talent, capital and users so strong platforms can reach scale.' },
        { number: '03', label: 'CAPITAL', text: 'Rebuild explicitly calls on venture capital, accelerators, foundations and other institutions to direct resources toward this emerging industry.' }
      ],
      subject: 'The Rebuild Letter — an open category in European social platforms',
      message: 'Dear [Name],\n\nI wanted to put something in front of you directly: the Rebuild Letter, from a gathering of 200 people in Copenhagen this March, making the case that European social platforms are an open, underfunded category — the kind of category-defining opportunity that usually only comes around once.\n\nThe thesis is straightforward: regulation (DSA, DMA) has already reshaped the competitive terrain in Europe; what\'s missing is capital willing to back the builders — across every model, from venture-scale startups to cooperatives — who can actually fill it. The letter is a call to action to private and public capital alike to move now, while the opening exists.\n\nIt\'s at letter.rebuild.net. I think this is worth fifteen minutes of your time — both to see the letter and to hear which teams in this space I\'d point you toward. Can we find a time this week or next?\n\nRegards,\n[Your name]',
      tip: 'Swap this: one company in their portfolio that already fits the thesis.',
      shareText: 'Europe doesn\'t need to start building social platforms from zero. Hundreds already exist. The Rebuild Letter argues that the next step is giving the ecosystem the capital and momentum to scale.'
    },
    {
      id: 'school', label: 'A school or parent', band: 'research', lever: 'PROTECT',
      headline: 'The digital spaces children grow up in were not designed around their needs.',
      arguments: [
        { number: '01', label: 'CHILDREN', text: 'The Rebuild Letter explicitly identifies harm to children as one consequence of today\'s platform environment.' },
        { number: '02', label: 'ATTENTION', text: 'Platforms can reward people\'s time through meaningful relationships instead of designing primarily for addictive engagement.' },
        { number: '03', label: 'BELONGING', text: 'Better social products can be designed around belonging, safety and stronger communities.' }
      ],
      subject: 'The Rebuild Letter — platforms our children deserve',
      message: 'Dear [Name],\n\nI\'m writing to share the Rebuild Letter with you. It\'s a call, signed by 200 people in Copenhagen this March, for Europe to build better social platforms — and it speaks directly to what we deal with every day: the impact of these platforms on children and young people.\n\nThe letter argues that the platforms children grow up inside were not designed around their needs. They reward attention extraction over meaningful relationships, and their effects on mental health, social development and community are well documented. But the answer isn\'t only regulation — it\'s building alternatives designed around belonging, safety and stronger communities from the start.\n\nYou can read and sign it at letter.rebuild.net. I think this matters for [our school/our children], and I\'d value your support in sharing it with other parents and educators in your network.\n\nWarm regards,\n[your name]',
      tip: 'Swap this: a specific incident or concern from your school community that makes this concrete.',
      shareText: 'The platforms children grow up inside shape their relationships and communities. The Rebuild Letter argues that we can design social technology around belonging rather than attention extraction.'
    }
  ];

  var PLATFORMS = [
    { name: 'Mastodon', url: 'https://mastodon.social', country: 'DE' },
    { name: 'Bluesky', url: 'https://bsky.app', country: 'US' },
    { name: 'Pixelfed', url: 'https://pixelfed.org', country: 'CA' },
    { name: 'Matrix', url: 'https://app.element.io', country: 'UK' },
    { name: 'Signal', url: 'https://signal.org', country: 'US' },
    { name: 'PeerTube', url: 'https://joinpeertube.org', country: 'FR' },
    { name: 'Lemmy', url: 'https://join-lemmy.org', country: 'DE' },
    { name: 'Mobilizon', url: 'https://joinmobilizon.org', country: 'FR' },
    { name: 'Friendica', url: 'https://friendi.ca', country: 'DE' },
    { name: 'BookWyrm', url: 'https://bookwyrm.social', country: 'US' },
    { name: 'Bonfire', url: 'https://bonfire.cafe', country: 'EU' },
    { name: 'Funkwhale', url: 'https://funkwhale.audio', country: 'FR' },
    { name: 'Diaspora', url: 'https://diasporafoundation.org', country: 'DE' },
    { name: 'Nextcloud', url: 'https://nextcloud.com', country: 'DE' },
    { name: 'Threema', url: 'https://threema.ch', country: 'CH' }
  ];

  // --- State ---
  var selected = RECIPIENTS[0].id;
  var sentState = loadSent();

  function loadSent() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); }
    catch (e) { return {}; }
  }
  function saveSent() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(sentState)); } catch (e) {}
  }

  function bandFor(id) {
    return BANDS.find(function (b) { return b.id === id; });
  }

  function shareUrl(recipientId) {
    return SITE_URL + (recipientId ? '?for=' + encodeURIComponent(recipientId) : '');
  }

  // --- Render recipient list ---
  function renderRecipientList() {
    var list = document.getElementById('recipient-list');
    if (!list) return;
    list.innerHTML = '';

    BANDS.forEach(function (band) {
      var group = document.createElement('div');
      group.className = 'recipient-group';

      var header = document.createElement('div');
      header.className = 'recipient-group-header';
      header.innerHTML = '<span class="band-bar" style="background:' + band.color + '"></span>' +
        '<span class="band-label">' + band.label + '</span>';
      group.appendChild(header);

      RECIPIENTS.filter(function (r) { return r.band === band.id; }).forEach(function (r) {
        var btn = document.createElement('button');
        btn.className = 'recipient-btn' + (r.id === selected ? ' active' : '') + (sentState[r.id] ? ' is-sent' : '');
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-selected', r.id === selected ? 'true' : 'false');
        btn.setAttribute('data-id', r.id);
        btn.innerHTML = '<span class="recipient-label">' + r.label + '</span>' +
          '<span class="recipient-lever" style="color:' + band.color + '">' + r.lever + '</span>';
        btn.addEventListener('click', function () {
          selected = r.id;
          renderRecipientList();
          renderPanels();
          renderComposer();
        });
        group.appendChild(btn);
      });

      list.appendChild(group);
    });
  }

  // --- Render argument + message panels ---
  function renderPanels() {
    var r = RECIPIENTS.find(function (x) { return x.id === selected; });
    if (!r) return;
    var band = bandFor(r.band);

    // Argument panel
    var argPanel = document.getElementById('argument-panel');
    var argsHtml = '<div class="arg-tag" style="color:' + band.color + '">' +
      r.label.toUpperCase() + ' · ' + r.lever + '</div>' +
      '<h3 class="arg-headline">' + r.headline + '</h3>' +
      '<ol class="arg-list">';
    r.arguments.forEach(function (a) {
      argsHtml += '<li class="arg-item">' +
        '<span class="arg-number" style="color:' + band.color + '">' + a.number + '</span>' +
        '<span class="arg-label">' + a.label + '</span>' +
        '<span class="arg-text">' + a.text + '</span>' +
        '</li>';
    });
    argsHtml += '</ol>';
    argPanel.innerHTML = argsHtml;

    // Message panel
    var msgPanel = document.getElementById('message-panel');
    var msgBody = r.message.replace(/\[([^\]]+)\]/g, '<span class="ph">[$1]</span>');
    msgBody = msgBody.replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br>');

    var msgHtml = '<div class="msg-subject">' +
      '<span class="msg-subject-label">Subject</span>' +
      '<span class="msg-subject-val">' + r.subject + '</span>' +
      '</div>' +
      '<div class="msg-body"><p>' + msgBody + '</p></div>' +
      '<p class="msg-tip"><strong>Swap this:</strong> ' + r.tip.replace('Swap this: ', '') + '</p>' +
      '<div class="msg-actions">' +
      '<button class="copy-btn" id="copy-msg-body" type="button">Copy message</button>' +
      '<button class="copy-btn copy-btn-outline" id="copy-msg-subject" type="button">Copy subject</button>' +
      '<label class="sent-check"><input type="checkbox" id="sent-check"' + (sentState[r.id] ? ' checked' : '') + '> Sent</label>' +
      '</div>';
    msgPanel.innerHTML = msgHtml;

    // Wire up message panel buttons
    document.getElementById('copy-msg-body').addEventListener('click', function () {
      copyText(r.message.replace(/\[([^\]]+)\]/g, '[$1]'), this);
    });
    document.getElementById('copy-msg-subject').addEventListener('click', function () {
      copyText(r.subject, this);
    });
    document.getElementById('sent-check').addEventListener('change', function () {
      if (this.checked) { sentState[r.id] = 1; } else { delete sentState[r.id]; }
      saveSent();
      renderRecipientList();
      renderTracker();
    });
  }

  // --- Render tracker ---
  function renderTracker() {
    var count = Object.keys(sentState).length;
    var total = RECIPIENTS.length;
    var countEl = document.getElementById('share-count');
    var fillEl = document.getElementById('share-fill');
    if (countEl) countEl.textContent = count + ' of ' + total + ' shared';
    if (fillEl) fillEl.style.width = (count / total * 100) + '%';
  }

  // --- Render composer ---
  function renderComposer() {
    var r = RECIPIENTS.find(function (x) { return x.id === selected; });
    if (!r) return;
    var textarea = document.getElementById('share-textarea');
    if (textarea) {
      textarea.value = r.shareText + ' ' + shareUrl(r.id);
      updateCharCount();
    }
  }

  function updateCharCount() {
    var textarea = document.getElementById('share-textarea');
    var chars = document.getElementById('share-chars');
    if (textarea && chars) chars.textContent = textarea.value.length + ' characters';
  }

  // --- Render platform strip ---
  function renderPlatforms() {
    var list = document.getElementById('platform-list');
    if (!list) return;
    list.innerHTML = '';
    PLATFORMS.forEach(function (p) {
      var a = document.createElement('a');
      a.className = 'platform-chip';
      a.href = p.url;
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = p.name;
      list.appendChild(a);
    });
  }

  // --- Copy helper ---
  function copyText(text, btn) {
    var label = btn.textContent;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        btn.textContent = 'Copied';
        setTimeout(function () { btn.textContent = label; }, 1600);
      }).catch(function () {
        btn.textContent = 'Failed';
        setTimeout(function () { btn.textContent = label; }, 1600);
      });
    }
  }

  // --- Deep linking: ?for=investor ---
  function handleDeepLink() {
    var params = new URLSearchParams(window.location.search);
    var forParam = params.get('for');
    if (forParam) {
      var match = RECIPIENTS.find(function (r) { return r.id === forParam; });
      if (match) {
        selected = match.id;
      }
    }
  }

  // --- Init ---
  handleDeepLink();
  renderRecipientList();
  renderPanels();
  renderTracker();
  renderComposer();
  renderPlatforms();

  // Wire up composer
  var textarea = document.getElementById('share-textarea');
  if (textarea) textarea.addEventListener('input', updateCharCount);

  var copyMsgBtn = document.getElementById('copy-share-msg');
  if (copyMsgBtn) {
    copyMsgBtn.addEventListener('click', function () {
      copyText(document.getElementById('share-textarea').value, this);
    });
  }

  var copyLinkBtn = document.getElementById('copy-share-link');
  if (copyLinkBtn) {
    copyLinkBtn.addEventListener('click', function () {
      var r = RECIPIENTS.find(function (x) { return x.id === selected; });
      copyText(shareUrl(r ? r.id : null), this);
    });
  }

  var resetBtn = document.getElementById('share-reset');
  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      sentState = {};
      saveSent();
      renderRecipientList();
      renderPanels();
      renderTracker();
    });
  }

  // Scroll to share section if deep-linked
  var params = new URLSearchParams(window.location.search);
  if (params.get('for')) {
    setTimeout(function () {
      var el = document.getElementById('share');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 500);
  }

})();
