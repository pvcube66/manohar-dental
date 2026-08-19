/* ==========================================================================
   MANOHAR DENTAL CLINIC - FORMS SCRIPTS
   ========================================================================== */

function initConsultationForm() {
  const forms = document.querySelectorAll('.consult-form');
  const emailConfig = window.ManoharEmailJS || {};

  if (window.emailjs && emailConfig.publicKey) {
    window.emailjs.init({ publicKey: emailConfig.publicKey });
  }
  
  forms.forEach(form => {
    if (form.dataset.consultFormBound === 'true') return;
    form.dataset.consultFormBound = 'true';
    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const nameInput = form.querySelector('input[name="name"], input[placeholder*="name"]');
      const phoneInput = form.querySelector('input[type="tel"]');
      const treatmentSelect = form.querySelector('select');
      const dateInput = form.querySelector('input[type="date"]');
      const messageInput = form.querySelector('textarea[name="message"]');
      
      let isValid = true;

      if (!nameInput || !phoneInput) return;

      // Validate Name
      if (!nameInput.value.trim()) {
        showError(nameInput, 'Please enter your name');
        isValid = false;
      } else {
        clearError(nameInput);
      }

      // Validate Phone
      const phonePattern = /^[0-9]{10}$/;
      const digitsOnly = phoneInput.value.replace(/[\s-+]/g, '').slice(-10);
      if (!phoneInput.value.trim() || !phonePattern.test(digitsOnly)) {
        showError(phoneInput, 'Please enter a valid 10-digit mobile number');
        isValid = false;
      } else {
        clearError(phoneInput);
      }

      if (!isValid) return;

      const consultCard = form.closest('.consult-card') || form.parentElement;
      const successMsg = consultCard.querySelector('.form-success-message');
      const submitButton = form.querySelector('button[type="submit"], .form-submit-btn');
      const previousButtonText = submitButton ? submitButton.textContent : '';

      if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = 'Submitting...';
      }

      const payload = {
        subject: form.dataset.emailSubject || 'Appointment Request',
        name: nameInput.value.trim(),
        phone: phoneInput.value.trim(),
        treatment: treatmentSelect ? treatmentSelect.value : 'General Dental Consultation',
        preferred_date: dateInput ? dateInput.value : 'Flexible',
        message: messageInput ? messageInput.value.trim() : '',
        page_url: window.location.href
      };

      // GTM & GA4 DataLayer Push: Lead Generation
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({
          'event': 'generate_lead',
          'form_id': form.id || 'consult-form',
          'surgery_type': payload.treatment,
          'lead_name': payload.name,
          'page_location': window.location.href,
          'crm_sync': 'initiated'
      });

      // Meta (FB) Pixel Event via GTM
      window.dataLayer.push({
          'event': 'Lead',
          'content_name': payload.treatment,
          'content_category': 'Dental Consultation'
      });

      window.formSubmittedThisSession = true;

      // Extract all raw data for CRM
      const formData = new FormData(form);
      const rawData = Object.fromEntries(formData.entries());
      const coreFields = ['name', 'phone', 'email', 'whatsapp', 'mobile', 'full_name', 'first_name', 'last_name', 'user_email', 'treatment', 'preferred_date', 'message'];
      const attributes = {};
      
      for (const [key, value] of Object.entries(rawData)) {
          if (!coreFields.includes(key)) {
              attributes[key] = value;
          }
      }

      const crmPayload = {
          name: payload.name,
          phone: payload.phone,
          email: rawData.email || '',
          attributes: { ...attributes, treatment: payload.treatment, preferred_date: payload.preferred_date, message: payload.message },
          source_url: window.location.href,
          timestamp: new Date().toISOString()
      };

      // EmailJS Fallback Background logic (fire and forget)
      const canSendEmail = window.emailjs && emailConfig.publicKey && emailConfig.serviceId && emailConfig.templateId;
      if (canSendEmail) {
        window.emailjs.send(emailConfig.serviceId, emailConfig.templateId, payload).catch(e => console.warn('EmailJS failed', e));
      }

      // Background sync to CRM
      fetch('https://api.crm.vivtejsoftwaresolutions.com/api/internal-leads', {
          method: 'POST',
          mode: 'cors',
          keepalive: true,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(crmPayload)
      }).then(() => {
          const isLocalPublic = window.location.pathname.includes('/public/');
          window.location.href = (isLocalPublic ? '/public' : '') + '/thank-you.html';
      }).catch(err => {
          console.warn('CRM Sync: Standard fetch failed, attempting fallback...', err);
          fetch('https://api.crm.vivtejsoftwaresolutions.com/api/internal-leads', {
              method: 'POST',
              mode: 'no-cors',
              keepalive: true,
              body: JSON.stringify(crmPayload)
          }).then(() => {
              const isLocalPublic = window.location.pathname.includes('/public/');
              window.location.href = (isLocalPublic ? '/public' : '') + '/thank-you.html';
          });
      });
    });
  });

  function showError(input, msg) {
    const group = input.closest('.form-group');
    if (!group) return;
    
    let errorSpan = group.querySelector('.error-message');
    if (!errorSpan) {
      errorSpan = document.createElement('span');
      errorSpan.className = 'error-message';
      errorSpan.style.cssText = 'color: #ef4444; font-size: 0.8rem; font-weight: 500; margin-top: 4px;';
      group.appendChild(errorSpan);
    }
    errorSpan.textContent = msg;
    input.style.borderColor = '#ef4444';
  }

  function clearError(input) {
    const group = input.closest('.form-group');
    if (!group) return;
    
    const errorSpan = group.querySelector('.error-message');
    if (errorSpan) {
      group.removeChild(errorSpan);
    }
    input.style.borderColor = '';
  }
}

// Export initializers
window.Forms = {
  initConsultationForm
};
