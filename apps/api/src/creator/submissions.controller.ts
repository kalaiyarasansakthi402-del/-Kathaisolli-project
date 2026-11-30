import { Body, Controller, Headers, HttpCode, HttpStatus, Optional, Post } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CreatorService } from './creator.service';
import { CreateStorySubmissionDto } from './dto/story-submission.dto';

@ApiTags('Story Submissions')
@Controller('submissions')
export class SubmissionsController {
  constructor(
    private readonly creatorService: CreatorService,
    @Optional() private readonly jwt?: JwtService,
  ) {}

  @ApiOperation({ summary: 'Submit an audiobook story ZIP package for admin review' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async submitStory(
    @Body() input: CreateStorySubmissionDto,
    @Headers('authorization') authHeader?: string,
  ) {
    let authenticatedUserId: string | null = null;
    if (authHeader?.startsWith('Bearer ') && this.jwt) {
      const token = authHeader.slice(7).trim();
      if (token) {
        try {
          const payload = await this.jwt.verifyAsync<{ sub?: string }>(token);
          if (payload?.sub) {
            authenticatedUserId = payload.sub;
          }
        } catch {
          // Optional authentication: proceed as guest submission if token is expired/invalid
        }
      }
    }

    return this.creatorService.createStorySubmission(input, authenticatedUserId);
  }
}
