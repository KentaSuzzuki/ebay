import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import openaiService from '../services/openaiService';
import { validateInput } from '../utils/validation';

const Chatbot = ({ onComplete }) => {
  const messagesEndRef = useRef(null);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: 'Hi there 👋'
    },
    {
      role: 'assistant',
      content: 'We\'re going to design a professional eBay listing template together. First question: what\'s the main background color and accent color?'
    }
  ]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [userInput, setUserInput] = useState('');
  const [templateData, setTemplateData] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [isGeneratingTemplates, setIsGeneratingTemplates] = useState(false);

  // Auto-scroll to bottom when new messages are added
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading, isGeneratingTemplates, scrollToBottom]);

  const questions = useMemo(() => [
    'What\'s the main background color and accent color?',
    'Do you want a header banner? If yes, what text should go in it?',
    'Do you want an image gallery? If yes, how many image slots?',
    'Which sections do you want included? (Item Details, Features, Shipping, Returns, About Seller, Contact)',
    'Do you want a footer? If yes, what text should it have?',
    'Should I use default safe formatting for fonts, sizes, borders, and mobile-friendly layout? (you can tweak later if needed)',
    'Any final requests before we generate the 4 HTML + CSS templates?',
    'Great! I have everything I need. Would you like me to generate the 4 HTML + CSS templates now?'
  ], []);

  const questionKeys = useMemo(() => [
    'colorsAndTheme',
    'headerBanner',
    'imageGallery',
    'contentSections',
    'footerSetup',
    'formatting',
    'finalRequests',
    'confirmation'
  ], []);

  const generateTemplates = useCallback(async (data) => {
    const prompt = `Based on the following template requirements, generate 4 different eBay listing templates with complete HTML and CSS code. Each template should be unique and professional.

Template Requirements:
- Colors & Theme: ${data.colorsAndTheme || 'Blue and white'}
- Header Banner: ${data.headerBanner || 'No header'}
- Image Gallery: ${data.imageGallery || 'No gallery'}
- Content Sections: ${data.contentSections || 'Item Details, Features, Shipping'}
- Footer: ${data.footerSetup || 'No footer'}
- Formatting: ${data.formatting || 'Default safe formatting'}
- Final Requests: ${data.finalRequests || 'None'}

Create 4 templates with these themes:
1. Modern Professional - Clean, contemporary design
2. Elegant Classic - Traditional, sophisticated styling
3. Bold Dynamic - Eye-catching, vibrant design
4. Minimalist Clean - Simple, focused layout

For each template, provide:
- Complete HTML structure with embedded CSS
- Mobile-responsive design
- Professional appearance suitable for eBay listings
- Use placeholder text like "Your Product Title", "Product description goes here...", etc.

Format the response as JSON with this structure:
{
  "templates": [
    {
      "id": 1,
      "name": "Template Name",
      "description": "Template description",
      "html": "complete HTML code here",
      "preview": "base64 encoded preview image or description"
    }
  ]
}`;

    const messages = [
      {
        role: 'system',
        content: 'You are an expert web designer specializing in eBay listing templates. Create professional, responsive HTML/CSS templates that work well for eBay listings. Always respond with valid JSON format.'
      },
      {
        role: 'user',
        content: prompt
      }
    ];

    try {
      const response = await openaiService.generateResponse(messages);
      // Try to parse the JSON response
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('Invalid JSON response from OpenAI');
      }
    } catch (error) {
      console.error('Error generating templates:', error);
      // Fallback to static templates
      return generateFallbackTemplates(data);
    }
  }, []);

  const getNextResponse = useCallback(() => {
    if (currentQuestion < questions.length - 1) {
      return `Great! ${questions[currentQuestion + 1]}`;
    } else {
      return 'Perfect! I have all the information I need. Let me create some template options for your eBay listing.';
    }
  }, [currentQuestion, questions]);

  const generateFallbackTemplates = (data) => {
    const mainColor = data.colorsAndTheme?.split(' ')[0] || '#007185';
    const accentColor = data.colorsAndTheme?.split(' ')[2] || '#ffffff';
    
    return {
      templates: [
        {
          id: 1,
          name: 'Modern Professional',
          description: 'Clean, contemporary design perfect for tech products',
          html: `<!DOCTYPE html>
<html>
<head>
<style>
.ebay-template {
  font-family: Arial, sans-serif;
  max-width: 800px;
  margin: 0 auto;
  background: white;
  border: 1px solid #ddd;
  border-radius: 8px;
  overflow: hidden;
}
.header {
  background: linear-gradient(135deg, ${mainColor}, ${accentColor});
  color: white;
  padding: 20px;
  text-align: center;
}
.header h1 {
  margin: 0;
  font-size: 24px;
  font-weight: bold;
}
.content {
  padding: 20px;
}
.section {
  margin-bottom: 20px;
  padding: 15px;
  border-left: 4px solid ${mainColor};
  background: #f9f9f9;
}
.section h3 {
  color: ${mainColor};
  margin-top: 0;
}
.footer {
  background: ${mainColor};
  color: white;
  padding: 15px;
  text-align: center;
  font-size: 14px;
}
@media (max-width: 600px) {
  .ebay-template { margin: 10px; }
  .header h1 { font-size: 20px; }
}
</style>
</head>
<body>
<div class="ebay-template">
  <div class="header">
    <h1>Your Product Title</h1>
  </div>
  <div class="content">
    <div class="section">
      <h3>Item Details</h3>
      <p>Product description goes here...</p>
    </div>
    <div class="section">
      <h3>Key Features</h3>
      <p>• Feature 1<br/>• Feature 2<br/>• Feature 3</p>
    </div>
    <div class="section">
      <h3>Shipping & Returns</h3>
      <p>Shipping information and return policy details...</p>
    </div>
  </div>
  <div class="footer">
    <p>Thank you for your purchase!</p>
  </div>
</div>
</body>
</html>`
        },
        {
          id: 2,
          name: 'Elegant Classic',
          description: 'Traditional, sophisticated styling for premium products',
          html: `<!DOCTYPE html>
<html>
<head>
<style>
.ebay-template {
  font-family: Georgia, serif;
  max-width: 800px;
  margin: 0 auto;
  background: #fafafa;
  border: 2px solid ${mainColor};
  box-shadow: 0 4px 8px rgba(0,0,0,0.1);
}
.header {
  background: ${mainColor};
  color: white;
  padding: 25px;
  text-align: center;
  border-bottom: 3px solid ${accentColor};
}
.header h1 {
  margin: 0;
  font-size: 28px;
  font-weight: normal;
  letter-spacing: 1px;
}
.content {
  padding: 30px;
  background: white;
}
.section {
  margin-bottom: 25px;
  padding: 20px;
  border: 1px solid #e0e0e0;
  border-radius: 5px;
  background: white;
}
.section h3 {
  color: ${mainColor};
  margin-top: 0;
  font-size: 18px;
  border-bottom: 2px solid ${mainColor};
  padding-bottom: 5px;
}
.footer {
  background: #333;
  color: white;
  padding: 20px;
  text-align: center;
  font-style: italic;
}
</style>
</head>
<body>
<div class="ebay-template">
  <div class="header">
    <h1>Premium Product</h1>
  </div>
  <div class="content">
    <div class="section">
      <h3>Product Description</h3>
      <p>Comprehensive product information and details...</p>
    </div>
    <div class="section">
      <h3>Features & Benefits</h3>
      <p>• Premium quality materials<br/>• Professional craftsmanship<br/>• Excellent value for money</p>
    </div>
    <div class="section">
      <h3>Shipping Information</h3>
      <p>Fast and secure shipping options available...</p>
    </div>
  </div>
  <div class="footer">
    <p>Quality you can trust</p>
  </div>
</div>
</body>
</html>`
        },
        {
          id: 3,
          name: 'Bold Dynamic',
          description: 'Eye-catching, vibrant design for attention-grabbing listings',
          html: `<!DOCTYPE html>
<html>
<head>
<style>
.ebay-template {
  font-family: 'Arial Black', Arial, sans-serif;
  max-width: 800px;
  margin: 0 auto;
  background: linear-gradient(45deg, ${mainColor}, ${accentColor});
  border-radius: 15px;
  overflow: hidden;
  box-shadow: 0 8px 20px rgba(0,0,0,0.2);
}
.header {
  background: rgba(0,0,0,0.8);
  color: white;
  padding: 25px;
  text-align: center;
}
.header h1 {
  margin: 0;
  font-size: 32px;
  text-transform: uppercase;
  letter-spacing: 2px;
  text-shadow: 2px 2px 4px rgba(0,0,0,0.5);
}
.content {
  background: white;
  margin: 20px;
  border-radius: 10px;
  padding: 25px;
}
.section {
  margin-bottom: 20px;
  padding: 20px;
  background: linear-gradient(135deg, #f8f9fa, #e9ecef);
  border-radius: 8px;
  border-left: 5px solid ${mainColor};
}
.section h3 {
  color: ${mainColor};
  margin-top: 0;
  font-size: 20px;
  text-transform: uppercase;
}
.footer {
  background: rgba(0,0,0,0.9);
  color: white;
  padding: 20px;
  text-align: center;
  font-weight: bold;
}
</style>
</head>
<body>
<div class="ebay-template">
  <div class="header">
    <h1>AMAZING DEAL!</h1>
  </div>
  <div class="content">
    <div class="section">
      <h3>Product Highlights</h3>
      <p>Don't miss out on this incredible offer...</p>
    </div>
    <div class="section">
      <h3>Why Choose This?</h3>
      <p>• Superior quality and performance<br/>• Excellent customer reviews<br/>• Fast shipping available</p>
    </div>
    <div class="section">
      <h3>Shipping & Returns</h3>
      <p>Quick delivery and hassle-free returns...</p>
    </div>
  </div>
  <div class="footer">
    <p>DON'T MISS OUT!</p>
  </div>
</div>
</body>
</html>`
        },
        {
          id: 4,
          name: 'Minimalist Clean',
          description: 'Simple, focused layout for clean, professional appearance',
          html: `<!DOCTYPE html>
<html>
<head>
<style>
.ebay-template {
  font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
  max-width: 800px;
  margin: 0 auto;
  background: white;
  border: 1px solid #e1e1e1;
}
.header {
  background: ${mainColor};
  color: white;
  padding: 20px;
  text-align: center;
}
.header h1 {
  margin: 0;
  font-size: 24px;
  font-weight: 300;
}
.content {
  padding: 30px;
}
.section {
  margin-bottom: 30px;
  padding-bottom: 20px;
  border-bottom: 1px solid #f0f0f0;
}
.section:last-child {
  border-bottom: none;
}
.section h3 {
  color: ${mainColor};
  margin-top: 0;
  margin-bottom: 15px;
  font-size: 18px;
  font-weight: 500;
}
.section p {
  line-height: 1.6;
  color: #555;
  margin: 0;
}
.footer {
  background: #f8f9fa;
  padding: 20px;
  text-align: center;
  color: #666;
  font-size: 14px;
}
</style>
</head>
<body>
<div class="ebay-template">
  <div class="header">
    <h1>Product Listing</h1>
  </div>
  <div class="content">
    <div class="section">
      <h3>Description</h3>
      <p>Clear and concise product description...</p>
    </div>
    <div class="section">
      <h3>Features</h3>
      <p>• Clean design<br/>• High quality<br/>• Easy to use<br/>• Great value</p>
    </div>
    <div class="section">
      <h3>Shipping</h3>
      <p>Standard shipping information...</p>
    </div>
  </div>
  <div class="footer">
    <p>Thank you for your interest</p>
  </div>
</div>
</body>
</html>`
        }
      ]
    };
  };

  const handleSendMessage = useCallback(async () => {
    if (!userInput.trim()) return;

    // Basic validation
    const validation = validateInput(userInput.trim());
    if (!validation.isValid) {
      setValidationError(validation.error);
      return;
    }

    setValidationError('');

    const userMessage = {
      role: 'user',
      content: userInput.trim()
    };

    setMessages(prev => [...prev, userMessage]);
    
    // Store the answer
    const updatedData = {
      ...templateData,
      [questionKeys[currentQuestion]]: userInput.trim()
    };
    setTemplateData(updatedData);

    setUserInput('');
    setIsLoading(true);

    // Check if this is the final confirmation question
    if (currentQuestion === questions.length - 1) {
      // User confirmed, generate templates
      if (userInput.toLowerCase().includes('yes') || userInput.toLowerCase().includes('y')) {
        setIsGeneratingTemplates(true);
        try {
          const templates = await generateTemplates(updatedData);
          const assistantMessage = {
            role: 'assistant',
            content: 'Perfect! I\'ve generated 4 professional templates for you. Let\'s move to the next step where you can choose your favorite!'
          };
          setMessages(prev => [...prev, assistantMessage]);
          onComplete({ templates: templates.templates, templateData: updatedData });
        } catch (error) {
          console.error('Error generating templates:', error);
          const assistantMessage = {
            role: 'assistant',
            content: 'I encountered an error generating the templates. Let me try again with a simpler approach...'
          };
          setMessages(prev => [...prev, assistantMessage]);
          // Fallback to static templates
          const fallbackTemplates = generateFallbackTemplates(updatedData);
          const fallbackMessage = {
            role: 'assistant',
            content: 'Here are your templates! Let\'s move to the next step.'
          };
          setMessages(prev => [...prev, fallbackMessage]);
          onComplete({ templates: fallbackTemplates.templates, templateData: updatedData });
        }
        setIsGeneratingTemplates(false);
        setIsLoading(false);
        return;
      }
    }

    // Generate AI response for non-final questions
    try {
      const conversationHistory = messages.map(msg => ({
        role: msg.role,
        content: msg.content
      }));

      const aiResponse = await openaiService.generateChatResponse(
        conversationHistory,
        questions[currentQuestion],
        userInput.trim()
      );

      const assistantMessage = {
        role: 'assistant',
        content: aiResponse
      };
      
      setMessages(prev => [...prev, assistantMessage]);
      setIsLoading(false);
      
      if (currentQuestion < questions.length - 1) {
        setCurrentQuestion(currentQuestion + 1);
      }
    } catch (error) {
      console.error('Error getting AI response:', error);
      // Fallback to simple response
      const assistantMessage = {
        role: 'assistant',
        content: getNextResponse()
      };
      
      setMessages(prev => [...prev, assistantMessage]);
      setIsLoading(false);
      
      if (currentQuestion < questions.length - 1) {
        setCurrentQuestion(currentQuestion + 1);
      }
    }
  }, [userInput, currentQuestion, templateData, messages, questions, questionKeys, onComplete, generateTemplates, getNextResponse]);

  const handleKeyPress = useCallback((e) => {
    if (e.key === 'Enter') {
      handleSendMessage();
    }
  }, [handleSendMessage]);

  return (
    <div className="chatbot-container">
      <div className="chatbot-header">
        <h2>Design Your eBay Template</h2>
        <p>Let's create a professional template together!</p>
      </div>

      <div className="chat-messages" role="log" aria-live="polite" aria-label="Chat conversation">
        {messages.map((message, index) => (
          <div key={index} className={`message ${message.role}`}>
            <div className="message-content">
              {message.content}
            </div>
          </div>
        ))}
        {(isLoading || isGeneratingTemplates) && (
          <div className="message assistant">
            <div className="message-content loading">
              <div className="typing-indicator" aria-label="AI is typing">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {currentQuestion < questions.length && (
        <div className="chat-input-container">
          <div className="current-question">
            <strong>Question {currentQuestion + 1}:</strong> {questions[currentQuestion]}
          </div>
          <div className="input-group">
            <input
              type="text"
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type your answer here..."
              className="chat-input"
              maxLength={500}
              aria-label={`Answer to question ${currentQuestion + 1}: ${questions[currentQuestion]}`}
              aria-describedby={validationError ? "validation-error" : undefined}
            />
            <button 
              onClick={handleSendMessage}
              className="btn"
              disabled={!userInput.trim() || isLoading || isGeneratingTemplates}
              aria-label="Send your answer"
            >
              {isGeneratingTemplates ? 'Generating...' : isLoading ? 'Sending...' : 'Send'}
            </button>
          </div>
          {validationError && (
            <div id="validation-error" className="error" style={{ marginTop: '8px' }}>
              {validationError}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Chatbot;
