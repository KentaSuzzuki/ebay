import React, { useState, useEffect } from 'react';
import openaiService from '../services/openaiService';

const TemplateSelector = ({ onSelect, onBack, listingData }) => {
  const [templates, setTemplates] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    generateTemplates();
  }, [listingData]);

  const generateTemplates = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await openaiService.generateTemplates(listingData);
      setTemplates(response.templates);
    } catch (error) {
      console.error('Error generating templates:', error);
      setError('Failed to generate templates. Please try again.');
      // Use fallback templates
      const fallback = openaiService.getFallbackTemplates(listingData);
      setTemplates(fallback.templates);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="template-selector">
      <div className="template-header">
        <button onClick={onBack} className="btn btn-back">← Back to Questions</button>
        <h2>Choose Your Template</h2>
        <p>AI-generated templates customized for your product. You can customize them further in the editor.</p>
      </div>

      {isLoading && (
        <div className="loading">
          <div className="loading-spinner"></div>
          <p>Generating custom templates for your product...</p>
        </div>
      )}

      {error && (
        <div className="error">
          {error}
          <button onClick={generateTemplates} className="btn" style={{ marginLeft: '10px' }}>
            Retry
          </button>
        </div>
      )}

      {!isLoading && templates.length > 0 && (
        <div className="templates-grid">
          {templates.map(template => (
            <div key={template.id} className="template-card">
              <div className="template-preview">
                <div dangerouslySetInnerHTML={{ __html: template.html }} />
              </div>
              <div className="template-info">
                <h3>{template.name}</h3>
                <p>{template.description}</p>
                <div className="template-features">
                  <h4>Features:</h4>
                  <ul>
                    {template.features.map((feature, index) => (
                      <li key={index}>{feature}</li>
                    ))}
                  </ul>
                </div>
                <button 
                  onClick={() => onSelect(template)}
                  className="btn template-select-btn"
                >
                  Select This Template
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TemplateSelector;
