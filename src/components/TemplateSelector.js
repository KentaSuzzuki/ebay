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
    // Create a mini iframe to show the actual AI-generated template
    return (
      <div className="template-preview">
        <iframe
          srcDoc={template.html}
          title={`Preview of ${template.name}`}
          className="template-preview-iframe"
          sandbox="allow-same-origin"
        />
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