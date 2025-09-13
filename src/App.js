import React, { useState } from 'react';
import Chatbot from './components/Chatbot';
import TemplateSelector from './components/TemplateSelector';
import VisualEditor from './components/VisualEditor';
import './App.css';

function App() {
  const [currentStep, setCurrentStep] = useState('chatbot');
  const [listingData, setListingData] = useState({});
  const [selectedTemplate, setSelectedTemplate] = useState(null);

  const handleChatbotComplete = (data) => {
    setListingData(data);
    setCurrentStep('templates');
  };

  const handleTemplateSelect = (template) => {
    setSelectedTemplate(template);
    setCurrentStep('editor');
  };

  const handleBackToTemplates = () => {
    setCurrentStep('templates');
  };

  const handleBackToChatbot = () => {
    setCurrentStep('chatbot');
  };

  return (
    <div className="App">
      <header className="app-header">
        <h1>eBay Listing Generator</h1>
        <div className="step-indicator">
          <span className={currentStep === 'chatbot' ? 'active' : ''}>1. Chat</span>
          <span className={currentStep === 'templates' ? 'active' : ''}>2. Template</span>
          <span className={currentStep === 'editor' ? 'active' : ''}>3. Edit</span>
        </div>
      </header>

      <main className="container">
        {currentStep === 'chatbot' && (
          <Chatbot onComplete={handleChatbotComplete} />
        )}
        
        {currentStep === 'templates' && (
          <TemplateSelector 
            onSelect={handleTemplateSelect}
            onBack={handleBackToChatbot}
            listingData={listingData}
          />
        )}
        
        {currentStep === 'editor' && (
          <VisualEditor 
            template={selectedTemplate}
            listingData={listingData}
            onBack={handleBackToTemplates}
          />
        )}
      </main>
    </div>
  );
}

export default App;
