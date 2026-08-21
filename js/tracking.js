(function() {
  var sessionId = localStorage.getItem('tracking_session_id');
  if (!sessionId) {
    sessionId = 'sess_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    localStorage.setItem('tracking_session_id', sessionId);
  }

  var params = new URLSearchParams(window.location.search);

  function makeEventId() {
    return 'evt_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }

  var payload = {
    gclid: params.get('gclid'),
    utm_source: params.get('utm_source'),
    utm_medium: params.get('utm_medium'),
    utm_campaign: params.get('utm_campaign'),
    utm_term: params.get('utm_term'),
    utm_content: params.get('utm_content'),
    page: window.location.pathname,
    referrer: document.referrer,
    session_id: sessionId,
    event_type: 'page_view',
    event_id: makeEventId()
  };

  fetch('/api/track-visitor', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  }).catch(function() {});

  window.trackEvent = function(eventType, metadata) {
    fetch('/api/track-visitor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        session_id: sessionId,
        event_type: eventType,
        page: window.location.pathname,
        metadata: metadata || {},
        event_id: makeEventId()
      })
    }).catch(function() {});
  };

  document.querySelectorAll('a[href^="tel:"]').forEach(function(el) {
    el.addEventListener('click', function() {
      window.trackEvent('phone_click', { number: el.href.replace('tel:', '') });
    });
  });

  document.querySelectorAll('a[href*="whatsapp"], a[href*="wa.me"]').forEach(function(el) {
    el.addEventListener('click', function() {
      window.trackEvent('whatsapp_click');
    });
  });

  document.querySelectorAll('form').forEach(function(form) {
    form.addEventListener('submit', function() {
      window.trackEvent('form_submit', { form_id: form.id || form.action });
    });
  });
})();
