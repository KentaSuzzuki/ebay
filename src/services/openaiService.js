const OPENAI_API_KEY = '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';
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';

class OpenAIService {
  async generateResponse(messages) {
    try {
      const response = await fetch(OPENAI_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${OPENAI_API_KEY}`
        },
        body: JSON.stringify({
          model: 'gpt-5',
          messages: messages,
          max_tokens: 500,
          temperature: 0.7
        })
      });

      if (!response.ok) {
        throw new Error(`OpenAI API error: ${response.status}`);
      }

      const data = await response.json();
      return data.choices[0].message.content;
    } catch (error) {
      console.error('Error calling OpenAI API:', error);
      throw error;
    }
  }

  async generateTemplates(listingData) {
    const prompt = `Based on the following product information, generate 4 different eBay listing templates with HTML and CSS. Each template should be unique and suitable for this specific product.

    Product Information:
    - Name: ${listingData.productName}
    - Category: ${listingData.category}
    - Condition: ${listingData.condition}
    - Price: $${listingData.price}
    - Features: ${listingData.features}
    - Policies: ${listingData.policies}
    - Additional Info: ${listingData.additionalInfo}

    Please create 4 templates with these themes:
    1. Modern/Professional - Clean, contemporary design
    2. Luxury/Premium - Elegant, high-end styling
    3. Tech/Innovation - Modern tech-focused design
    4. Classic/Traditional - Traditional eBay style

    For each template, provide:
    - Template name
    - Description
    - Complete HTML/CSS code
    - Key features list

    Format the response as JSON with this structure:
    {
      "templates": [
        {
          "id": 1,
          "name": "Template Name",
          "description": "Template description",
          "html": "complete HTML code here",
          "features": ["feature1", "feature2", "feature3", "feature4"]
        }
      ]
    }`;

    const messages = [
      {
        role: 'system',
        content: 'You are an expert eBay listing designer. Create professional, responsive HTML/CSS templates that work well for eBay listings. Always respond with valid JSON format.'
      },
      {
        role: 'user',
        content: prompt
      }
    ];

    try {
      const response = await this.generateResponse(messages);
      // Try to parse the JSON response
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('Invalid JSON response from OpenAI');
      }
    } catch (error) {
      console.error('Error generating templates:', error);
      // Fallback to static templates if API fails
      return this.getFallbackTemplates(listingData);
    }
  }

  async generateChatResponse(conversationHistory, currentQuestion, userAnswer) {
    const messages = [
      {
        role: 'system',
        content: 'You are a helpful assistant that asks questions to gather product information for eBay listings. Be friendly, concise, and ask one question at a time. After gathering all information, acknowledge that you have everything needed.'
      },
      ...conversationHistory,
      {
        role: 'user',
        content: userAnswer
      }
    ];

    return await this.generateResponse(messages);
  }

  getFallbackTemplates(listingData) {
    // Fallback templates if API fails
    return {
      templates: [
        {
          id: 1,
          name: 'Modern Product Showcase',
          description: 'Clean, modern design with product highlights',
          html: `
            <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; color: white; text-align: center; border-radius: 10px;">
              <h1 style="font-size: 2.5em; margin-bottom: 20px; text-shadow: 2px 2px 4px rgba(0,0,0,0.3);">${listingData.productName}</h1>
              <div style="background: rgba(255,255,255,0.1); padding: 20px; border-radius: 10px; margin: 20px 0;">
                <h2 style="margin-bottom: 15px;">Key Features</h2>
                <p style="font-size: 1.2em;">${listingData.features}</p>
              </div>
              <div style="background: rgba(255,255,255,0.2); padding: 15px; border-radius: 8px;">
                <strong style="font-size: 1.5em;">Price: $${listingData.price}</strong>
                <p style="margin: 10px 0;">Condition: ${listingData.condition}</p>
              </div>
            </div>
          `,
          features: ['Modern gradient background', 'Product name highlight', 'Feature callouts', 'Mobile responsive']
        },
        {
          id: 2,
          name: 'Classic eBay Style',
          description: 'Traditional eBay listing format',
          html: `
            <div style="background: white; border: 2px solid #007185; padding: 25px; border-radius: 8px;">
              <h2 style="color: #007185; border-bottom: 2px solid #007185; padding-bottom: 10px; margin-bottom: 20px;">
                ${listingData.productName}
              </h2>
              <div style="background: #f8f9fa; padding: 20px; margin: 20px 0; border-radius: 5px;">
                <strong style="font-size: 1.8em; color: #007185;">Price: $${listingData.price}</strong>
              </div>
              <div style="margin: 20px 0;">
                <p><strong>Category:</strong> ${listingData.category}</p>
                <p><strong>Condition:</strong> ${listingData.condition}</p>
                <p><strong>Features:</strong> ${listingData.features}</p>
              </div>
              ${listingData.policies ? `<div style="background: #e9ecef; padding: 15px; border-radius: 5px;"><strong>Policies:</strong> ${listingData.policies}</div>` : ''}
            </div>
          `,
          features: ['Traditional eBay styling', 'Clear pricing section', 'Condition display', 'Category information']
        },
        {
          id: 3,
          name: 'Premium Luxury',
          description: 'Elegant design for high-end products',
          html: `
            <div style="background: #1a1a1a; color: gold; padding: 40px; text-align: center; border-radius: 15px;">
              <div style="border: 2px solid gold; padding: 30px; border-radius: 15px;">
                <h1 style="font-size: 3em; margin-bottom: 20px; text-shadow: 2px 2px 4px rgba(0,0,0,0.5);">
                  ${listingData.productName}
                </h1>
                <div style="background: rgba(255,215,0,0.1); padding: 20px; margin: 20px 0; border-radius: 10px;">
                  <p style="font-size: 1.2em; margin-bottom: 10px;">Exclusive • Premium Quality • Limited Edition</p>
                  <strong style="font-size: 1.8em;">$${listingData.price}</strong>
                </div>
                <p style="font-size: 1.1em; line-height: 1.6;">${listingData.features}</p>
              </div>
            </div>
          `,
          features: ['Luxury black and gold theme', 'Premium typography', 'Exclusive branding', 'Elegant styling']
        },
        {
          id: 4,
          name: 'Tech Innovation',
          description: 'Tech-focused design with modern elements',
          html: `
            <div style="background: linear-gradient(45deg, #0f0f23, #1a1a2e, #16213e); color: #00d4ff; padding: 30px; border-radius: 10px;">
              <div style="border: 1px solid #00d4ff; padding: 25px; border-radius: 10px;">
                <h1 style="font-size: 2.2em; margin-bottom: 15px; text-align: center; text-shadow: 0 0 10px #00d4ff;">
                  ${listingData.productName}
                </h1>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin: 20px 0;">
                  <div style="background: rgba(0,212,255,0.1); padding: 15px; border-radius: 8px;">
                    <h3 style="color: #00d4ff;">Specifications</h3>
                    <p>${listingData.features}</p>
                  </div>
                  <div style="background: rgba(0,212,255,0.1); padding: 15px; border-radius: 8px;">
                    <h3 style="color: #00d4ff;">Pricing</h3>
                    <strong style="font-size: 1.5em;">$${listingData.price}</strong>
                    <p>Condition: ${listingData.condition}</p>
                  </div>
                </div>
              </div>
            </div>
          `,
          features: ['Tech-inspired gradient', 'Grid layout', 'Specification boxes', 'Modern blue accent']
        }
      ]
    };
  }
}

export default new OpenAIService();
