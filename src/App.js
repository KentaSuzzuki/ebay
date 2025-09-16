import React, { useState } from 'react';
import Chatbot from './components/Chatbot';
import TemplateSelector from './components/TemplateSelector';
import VisualEditor from './components/VisualEditor';
import ErrorBoundary from './components/ErrorBoundary';
import './App.css';

function App() {
  const [currentStep, setCurrentStep] = useState('chatbot');
  const [templateData, setTemplateData] = useState({});
  const [generatedTemplates, setGeneratedTemplates] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState(null);

  const handleChatbotComplete = (data) => {
    setTemplateData(data.templateData);
    setGeneratedTemplates(data.templates);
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
    <ErrorBoundary>
      <div className="App">
        <header className="app-header">
          <h1>eBay HTML/CSS Template Generator & Visual Editor</h1>
          <div className="step-indicator">
            <span className={currentStep === 'chatbot' ? 'active' : ''}>1. Generate Templates</span>
            <span className={currentStep === 'templates' ? 'active' : ''}>2. Choose Template</span>
            <span className={currentStep === 'editor' ? 'active' : ''}>3. Edit & Export Code</span>
          </div>
        </header>

        <main className="container">
          {currentStep === 'chatbot' && (
            <Chatbot onComplete={handleChatbotComplete} />
          )}
          
          {currentStep === 'templates' && (
            <TemplateSelector 
              templates={generatedTemplates}
              onSelect={handleTemplateSelect}
              onBack={handleBackToChatbot}
            />
          )}
          
          {currentStep === 'editor' && selectedTemplate && (
            <VisualEditor 
              template={selectedTemplate}
              onBack={handleBackToTemplates}
            />
          )}
        </main>
      </div>
    </ErrorBoundary>
  );
}

export default App;