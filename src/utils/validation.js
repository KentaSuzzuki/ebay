// HTML sanitization utility to prevent XSS attacks
export const sanitizeHTML = (html) => {
  if (!html || typeof html !== 'string') {
    return '';
  }

  // Create a temporary div to parse the HTML
  const tempDiv = document.createElement('div');
  tempDiv.textContent = html; // This escapes all HTML tags
  
  // Get the escaped content
  const escapedContent = tempDiv.innerHTML;
  
  // Clean up
  tempDiv.remove();
  
  return escapedContent;
};

// Alternative: Use DOMPurify if available (more robust)
export const sanitizeHTMLWithDOMPurify = (html) => {
  if (!html || typeof html !== 'string') {
    return '';
  }

  // Check if DOMPurify is available
  if (typeof window !== 'undefined' && window.DOMPurify) {
    return window.DOMPurify.sanitize(html, {
      ALLOWED_TAGS: ['div', 'span', 'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'strong', 'em', 'b', 'i', 'u', 'br', 'ul', 'ol', 'li', 'a'],
      ALLOWED_ATTR: ['style', 'class', 'id']
    });
  }

  // Fallback to basic sanitization
  return sanitizeHTML(html);
};

// Input validation utilities
export const validateInput = (input, type = 'text', maxLength = 1000) => {
  if (!input || typeof input !== 'string') {
    return { isValid: false, error: 'Input is required' };
  }

  if (input.length > maxLength) {
    return { isValid: false, error: `Input must be less than ${maxLength} characters` };
  }

  // Basic XSS prevention - remove script tags and dangerous attributes
  const dangerousPatterns = [
    /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
    /javascript:/gi,
    /on\w+\s*=/gi,
    /<iframe/gi,
    /<object/gi,
    /<embed/gi
  ];

  for (const pattern of dangerousPatterns) {
    if (pattern.test(input)) {
      return { isValid: false, error: 'Input contains potentially dangerous content' };
    }
  }

  return { isValid: true, error: null };
};
