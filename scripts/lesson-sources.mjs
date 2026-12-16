// Pure functions are embedded in the public bundle by patchLessonSources.
// Only a coarse category leaves this function; no URL/hostname is retained.
export function arrivalCategory(referrer, origin) {
  if (!referrer) return 'direct';
  try {
    const url = new URL(referrer);
    if (!['http:', 'https:'].includes(url.protocol)) return 'other-site';
    if (url.origin === origin) {
      if (url.pathname === '/') return 'site-home';
      if (['/lessons', '/lessons/', '/lessons.html'].includes(url.pathname)) return 'site-lessons';
      return 'site-other';
    }
    const host = url.hostname.toLowerCase().replace(/\.$/, '');
    const is = domain => host === domain || host.endsWith('.' + domain);
    // Specific school/mail hosts must precede broad search-provider matches.
    if (['mail.google.com', 'outlook.live.com', 'outlook.office.com', 'outlook.office365.com', 'mail.yahoo.com'].some(is)) return 'email';
    if (['classroom.google.com', 'instructure.com', 'schoology.com', 'clever.com', 'seesaw.me'].some(is) || host.endsWith('.edu') || /(^|\.)k12\.[a-z]{2}\.us$/.test(host) || /(^|\.)edu\.[a-z]{2}$/.test(host)) return 'school';
    if (['instagram.com', 'facebook.com', 'fb.com', 'fb.me', 't.co', 'x.com', 'twitter.com', 'linkedin.com', 'lnkd.in', 'tiktok.com', 'youtube.com', 'youtu.be', 'reddit.com', 'threads.net', 'threads.com', 'pinterest.com', 'pin.it', 'snapchat.com'].some(is)) return 'social';
    if (['bing.com', 'duckduckgo.com', 'yahoo.com', 'ecosia.org', 'search.brave.com', 'baidu.com', 'yandex.com', 'yandex.ru'].some(is) || /(^|\.)(google|yahoo)\.(com|[a-z]{2}|co\.[a-z]{2}|com\.[a-z]{2})$/.test(host)) return 'search';
    return 'other-site';
  } catch { return 'other-site'; }
}
export function linkTag(search) {
  const value = new URLSearchParams(search).get('from')?.toLowerCase();
  return value && /^[a-z0-9-]{1,32}$/.test(value) ? value : null;
}
export function patchLessonSources(code) {
  const replace = (old, next) => {
    if (code.split(old).length !== 2) throw new Error('Lesson source patch shape changed; do not serve this build.');
    code = code.replace(old, () => next);
  };
  replace('class LessonAnalytics {', `${arrivalCategory.toString()}\n${linkTag.toString()}\nclass LessonAnalytics {`);
  replace('this.event(o.step === 1 ? "attempt_start" : "continue");', 'this.event(o.step === 1 && !o.resumed ? "attempt_start" : "continue");');
  replace('this.queue.push({ v: 2,', 'const source = type === "attempt_start" ? this.o.source() : { from: null, via: null };\n    this.queue.push({ v: 3,');
  replace('device: this.o.device });', 'device: this.o.device, from: source.from, via: source.via });');
  replace('new LessonAnalytics({ ...config,', 'new LessonAnalytics({ ...config, source: () => ({ from: linkTag(location.search), via: arrivalCategory(document.referrer, location.origin) }),');
  return code;
}
