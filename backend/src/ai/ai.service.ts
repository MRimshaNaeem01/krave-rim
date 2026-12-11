import { Injectable } from '@nestjs/common';
import { AiNluService } from './ai-nlu.service';
import { AiSearchService } from './ai-search.service';
import { AiLanguageService } from './ai-language.service';
import type { AiFoodSearchDto } from './dto/ai-food-search.dto';
import type { AiLanguage } from './interfaces/ai.interfaces';

@Injectable()
export class AiService {
  constructor(
    private readonly nlu: AiNluService,
    private readonly search: AiSearchService,
    private readonly language: AiLanguageService,
  ) {}

  async foodSearch(dto: AiFoodSearchDto) {
    const parsed = this.nlu.parse(dto.query);
    const query = {
      ...parsed,
      budget: dto.budget ?? parsed.budget,
      categories: dto.category ? [dto.category] : parsed.categories,
      cuisine: dto.cuisine ?? parsed.cuisine,
      mealType: dto.mealType ?? parsed.mealType,
      language: (dto.language ?? parsed.language) as AiLanguage,
    };
    const result = await this.search.search(query, { limit: dto.limit ?? 12 });
    return {
      reply: this.language.searchReply(query, result),
      language: query.language,
      query,
      ...result,
    };
  }
}
