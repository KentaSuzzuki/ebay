import React, { useState } from 'react';

const TemplateSelector = ({ templates, onSelect, onBack }) => {
  const [selectedTemplateId, setSelectedTemplateId] = useState(null);

  const handleTemplateClick = (template) => {
    setSelectedTemplateId(template.id);
  };

  const handleSelectTemplate = () => {
    const selectedTemplate = templates.find(t => t.id === selectedTemplateId);
    if (selectedTemplate) {
      onSelect(selectedTemplate);
    }
  };

  const renderTemplatePreview = (template) => {
    // Extract actual content from the template HTML
    const extractTemplateContent = (html) => {
      const content = {
        header: 'Your Product Title',
        sections: [],
        footer: 'Thank you!'
      };

      // Extract header text
      const headerMatch = html.match(/<h1[^>]*>(.*?)<\/h1>/i);
      if (headerMatch) {
        content.header = headerMatch[1].replace(/<[^>]*>/g, '').trim() || 'Your Product Title';
      }

      // Extract section titles and content
      const sectionMatches = html.match(/<h3[^>]*>(.*?)<\/h3>/gi);
      if (sectionMatches) {
        sectionMatches.forEach(match => {
          const title = match.replace(/<[^>]*>/g, '').trim();
          if (title) {
            content.sections.push({ title, content: 'Content goes here...' });
          }
        });
      }

      // Extract footer text
      const footerMatch = html.match(/<p[^>]*class="[^"]*footer[^"]*"[^>]*>(.*?)<\/p>/i);
      if (footerMatch) {
        content.footer = footerMatch[1].replace(/<[^>]*>/g, '').trim() || 'Thank you!';
      }

      return content;
    };

    const templateContent = extractTemplateContent(template.html);
    
    // Extract colors and styles from the HTML for preview
    const colorMatch = template.html.match(/background.*?([#a-fA-F0-9]{6})/);
    const primaryColor = colorMatch ? colorMatch[1] : '#007185';
    
    // Determine template style based on name
    const getTemplateStyle = (name) => {
      switch(name.toLowerCase()) {
        case 'modern professional':
          return {
            headerBg: 'linear-gradient(135deg, #007185, #ffffff)',
            borderRadius: '8px',
            shadow: '0 4px 8px rgba(0,0,0,0.1)',
            fontFamily: 'Arial, sans-serif'
          };
        case 'elegant classic':
          return {
            headerBg: '#007185',
            borderRadius: '5px',
            shadow: '0 4px 8px rgba(0,0,0,0.1)',
            fontFamily: 'Georgia, serif',
            border: '2px solid #007185'
          };
        case 'bold dynamic':
          return {
            headerBg: 'linear-gradient(45deg, #007185, #ffffff)',
            borderRadius: '15px',
            shadow: '0 8px 20px rgba(0,0,0,0.2)',
            fontFamily: 'Arial Black, Arial, sans-serif',
            textTransform: 'uppercase'
          };
        case 'minimalist clean':
          return {
            headerBg: '#007185',
            borderRadius: '0px',
            shadow: 'none',
            fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
            fontWeight: '300'
          };
        default:
          return {
            headerBg: '#007185',
            borderRadius: '8px',
            shadow: '0 4px 8px rgba(0,0,0,0.1)',
            fontFamily: 'Arial, sans-serif'
          };
      }
    };
    
    const style = getTemplateStyle(template.name);
    
    return (
      <div className="template-preview" style={{ backgroundColor: '#f8f9fa' }}>
        <div className="preview-mini" style={{ 
          fontFamily: style.fontFamily,
          borderRadius: style.borderRadius,
          boxShadow: style.shadow,
          border: style.border || 'none',
          overflow: 'hidden'
        }}>
          <div className="preview-header" style={{ 
            background: style.headerBg,
            textTransform: style.textTransform || 'none',
            fontWeight: style.fontWeight || 'bold'
          }}>
            <div className="preview-title">{templateContent.header}</div>
          </div>
          <div className="preview-content">
            {templateContent.sections.slice(0, 2).map((section, index) => (
              <div key={index} className="preview-section">
                <div className="preview-section-title" style={{ color: primaryColor }}>
                  {section.title}
                </div>
                <div className="preview-text">{section.content}</div>
              </div>
            ))}
          </div>
          <div className="preview-footer" style={{ 
            background: primaryColor,
            fontWeight: template.name.toLowerCase().includes('bold') ? 'bold' : 'normal'
          }}>
            <div className="preview-footer-text">{templateContent.footer}</div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="template-selector">
      <div className="template-header">
        <button onClick={onBack} className="btn btn-back ui-button-row">← Back to Design</button>
        <h2>Choose Your Template</h2>
        <p>Select one of the 4 templates generated for you. You can customize it in the visual editor.</p>
      </div>

      <div className="templates-grid">
        {templates.map(template => (
          <div 
            key={template.id} 
            className={`template-card ${selectedTemplateId === template.id ? 'selected' : ''}`}
            onClick={() => handleTemplateClick(template)}
          >
            {renderTemplatePreview(template)}
            <div className="template-info">
              <h3>{template.name}</h3>
              <p>{template.description}</p>
              <div className="template-features">
                <span className="feature-tag">Mobile Responsive</span>
                <span className="feature-tag">eBay Compatible</span>
                <span className="feature-tag">Professional</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {selectedTemplateId && (
        <div className="template-actions">
          <button 
            onClick={handleSelectTemplate}
            className="btn btn-primary"
          >
            Edit This Template
          </button>
          <p className="action-note">You'll be taken to the visual editor where you can customize colors, text, and layout.</p>
        </div>
      )}
    </div>
  );
};

export default TemplateSelector;