import { Injectable } from '@nestjs/common';
import type { AiLanguage, AiMealPlannerResult, AiQuery, AiReorderPreview, AiSearchResult } from './interfaces/ai.interfaces';

@Injectable()
export class AiLanguageService {
  suggestions(language: AiLanguage): string[] {
    if (language === 'ur') {
      return [
        'مجھے 700 روپے سے کم میں برگر دکھاؤ',
        'دو افراد کے لیے 1500 روپے میں ڈنر تجویز کرو',
        'کوئی اچھا تیز مصالحہ والا چکن بتاؤ',
        'میرا پچھلا آرڈر دوبارہ دکھاؤ',
      ];
    }
    if (language === 'roman-ur') {
      return [
        'Mujhe 700 rupay se kam mein burger dikhao',
        'Do logon ke liye 1500 rupay ka dinner suggest karo',
        'Koi acha spicy chicken suggest karo',
        'Mera pichla order dobara dikhao',
      ];
    }
    return [
      'Find me a burger under Rs. 700',
      'Dinner for two under Rs. 1,500',
      'Suggest something spicy for dinner',
      'Show my previous orders for reorder',
    ];
  }

  greeting(language: AiLanguage): string {
    if (language === 'ur') {
      return 'السلام علیکم! میں KraveMate ہوں۔ آپ کے بجٹ، کھانے کی قسم یا زبان کے مطابق دستیاب ڈشز تلاش کر سکتا ہوں۔';
    }
    if (language === 'roman-ur') {
      return 'Assalam-o-alaikum! Main KraveMate hoon. Aap ke budget, khane ki category ya meal type ke hisaab se available dishes dhoond sakta hoon.';
    }
    return 'Hi! I am KraveMate. Tell me your budget, craving, cuisine, or meal type and I will search the live KraveRim menu.';
  }

  help(language: AiLanguage): string {
    if (language === 'ur') {
      return 'آپ لکھ سکتے ہیں: "مجھے 500 روپے میں بریانی دکھاؤ"، "دو افراد کے لیے ڈنر پلان کرو" یا "میرا پچھلا آرڈر دوبارہ دکھاؤ"۔ میں صرف آپ کے دستیاب مینو آئٹمز تجویز کروں گا اور قیمتیں آپ کے ڈیٹا بیس سے لوں گا۔';
    }
    if (language === 'roman-ur') {
      return 'Aap likh sakte hain: "Mujhe 500 rupay mein biryani dikhao", "Do logon ke liye dinner plan karo" ya "Mera pichla order dobara dikhao". Main sirf available menu items suggest karunga aur prices live database se loonga.';
    }
    return 'Try: "Show biryani under Rs. 500", "Plan dinner for two under Rs. 1,500", or "Reorder my last meal". I only recommend live, available menu items and always use database prices.';
  }

  searchReply(query: AiQuery, result: AiSearchResult): string {
    const count = result.items.length;
    if (!count) {
      if (query.language === 'ur') {
        return query.budget !== undefined
          ? `آپ کے PKR ${query.budget} بجٹ میں کوئی دستیاب ڈش نہیں ملی۔ بجٹ بڑھائیں یا کوئی دوسری قسم آزمائیں۔`
          : 'اس درخواست سے ملتی کوئی دستیاب ڈش نہیں ملی۔ کوئی دوسری قسم، کھانا یا بجٹ آزمائیں۔';
      }
      if (query.language === 'roman-ur') {
        return query.budget !== undefined
          ? `PKR ${query.budget} ke budget mein koi available dish nahi mili. Budget barhaayein ya doosri category try karein.`
          : 'Is request se milti koi available dish nahi mili. Doosri category, dish ya budget try karein.';
      }
      return query.budget !== undefined
        ? `I could not find an available dish under PKR ${query.budget}. Try a higher budget or a different craving.`
        : 'I could not find an available dish for that request. Try another dish, cuisine, or budget.';
    }

    const labels = query.categories.length ? query.categories.join(', ') : query.mealType !== 'any' ? query.mealType : 'dishes';
    const budgetText = query.budget !== undefined ? ` under PKR ${query.budget}` : '';
    if (query.language === 'ur') {
      return `میں نے ${labels} کے لیے ${count} دستیاب آئٹمز${budgetText} تلاش کیے ہیں۔ قیمتیں لائیو مینو سے ہیں — اپنی پسند کا آئٹم کارٹ میں شامل کریں۔`;
    }
    if (query.language === 'roman-ur') {
      return `Mujhe ${labels} ke liye ${count} available items${budgetText} mile hain. Prices live menu se hain — apni pasand ka item cart mein add karein.`;
    }
    return `I found ${count} available ${labels} option${count === 1 ? '' : 's'}${budgetText}. Prices are live from each restaurant menu — add what you like to your cart.`;
  }

  mealPlanReply(result: AiMealPlannerResult): string {
    const { language } = result;
    const best = result.plans[0];
    if (!best) {
      if (language === 'ur') return `PKR ${result.requirements.budget} میں ${result.requirements.people} افراد کے لیے مکمل meal nahi ban saka. نیچے alternatives دیکھیں یا بجٹ بڑھائیں۔`;
      if (language === 'roman-ur') return `PKR ${result.requirements.budget} mein ${result.requirements.people} logon ke liye complete meal nahi ban saka. Neeche alternatives dekhein ya budget barhaayein.`;
      return `I could not build a complete meal for ${result.requirements.people} people within PKR ${result.requirements.budget}. Check the alternatives or increase the budget.`;
    }
    const total = `PKR ${best.total}`;
    const remaining = `PKR ${best.remainingBudget}`;
    if (language === 'ur') {
      return `${best.restaurantName} سے ${best.peopleCovered} افراد کے لیے تجویز: ${best.items.map((i) => `${i.name} × ${i.quantity}`).join('، ')}۔ تخمینی کل ${total}، بجٹ باقی ${remaining}۔ حتمی ٹوٹل چیک آؤٹ پر ہوگا۔`;
    }
    if (language === 'roman-ur') {
      return `${best.restaurantName} se ${best.peopleCovered} logon ke liye suggestion: ${best.items.map((i) => `${i.name} x ${i.quantity}`).join(', ')}. Estimated total ${total}, budget baqi ${remaining}. Final total checkout par calculate hoga.`;
    }
    return `A meal plan from ${best.restaurantName} for ${best.peopleCovered} people: ${best.items.map((i) => `${i.name} x ${i.quantity}`).join(', ')}. Estimated total ${total}, with ${remaining} left in your budget. Final totals are calculated at checkout.`;
  }

  reorderReply(preview: AiReorderPreview, language: AiLanguage = 'en'): string {
    if (!preview.canReorder) {
      if (language === 'ur') return `${preview.orderNumber} اب دوبارہ آرڈر نہیں ہو سکتا۔ ${preview.message}`;
      if (language === 'roman-ur') return `${preview.orderNumber} ab dobara order nahi ho sakta. ${preview.message}`;
      return `${preview.orderNumber} cannot be reordered right now. ${preview.message}`;
    }
    const available = preview.items.filter((i) => i.isAvailable).length;
    const unavailable = preview.unavailableItems.length;
    if (language === 'ur') return `${preview.orderNumber} سے ${available} آئٹمز دستیاب ہیں${unavailable ? `، ${unavailable} دستیاب نہیں` : ''}۔ میں نے صرف موجودہ قیمتیں دکھائی ہیں؛ کارٹ دیکھ کر خود چیک آؤٹ کریں۔`;
    if (language === 'roman-ur') return `${preview.orderNumber} se ${available} items available hain${unavailable ? `, ${unavailable} unavailable` : ''}. Prices current hain; cart review karke khud checkout karein.`;
    return `${available} item${available === 1 ? '' : 's'} from ${preview.orderNumber} are available${unavailable ? `, ${unavailable} unavailable` : ''}. Prices shown are current — review your cart and complete checkout yourself.`;
  }
}
