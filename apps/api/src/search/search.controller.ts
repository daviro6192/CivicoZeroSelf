import { Controller, Req, Query } from '@nestjs/common';
import { Request } from 'express';
import { ControllerDefine, GlobalSearchQueryDto, GlobalSearchResultDto } from '@civicozero/shared';
import { SearchService } from './search.service';
import { AuthenticatedUser } from '../auth/types';

function getStudioId(req: Request): string {
  const user = req.user as AuthenticatedUser;
  if (!user.studioId) {
    throw new Error('No studio associated');
  }
  return user.studioId;
}

@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @ControllerDefine({
    method: 'GET',
    summary: 'global search across buildings tickets and condomini',
    roles: ['admin', 'staff'],
    response: GlobalSearchResultDto,
  })
  async globalSearch(@Req() req: Request, @Query() query: GlobalSearchQueryDto): Promise<GlobalSearchResultDto> {
    return this.searchService.globalSearch(getStudioId(req), query.q);
  }
}
