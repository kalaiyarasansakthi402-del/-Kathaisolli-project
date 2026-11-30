import { Transform } from 'class-transformer';
import {
  Equals,
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export const MAX_STORY_SUBMISSION_BYTES = 500 * 1024 * 1024; // 500 MB
export const ALLOWED_ZIP_CONTENT_TYPES = [
  'application/zip',
  'application/x-zip-compressed',
  'application/x-zip',
  'application/octet-stream',
] as const;

export class CreateStorySubmissionDto {
  @ApiProperty({ example: 'Kalaiyarasan' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  userName!: string;

  @ApiProperty({ example: 'author@example.com' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(320)
  email!: string;

  @ApiProperty({ example: 'Ponniyin Selvan - Part 1' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  bookTitle!: string;

  @ApiProperty({ example: 'Kalki Krishnamurthy' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  authorName!: string;

  @ApiPropertyOptional({ example: 'Kuganathan' })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() || undefined : value,
  )
  @IsString()
  @MaxLength(120)
  narratorName?: string;

  @ApiProperty({ example: 'submissions/sub-uuid/book-package.zip' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Matches(/^submissions\/[a-zA-Z0-9_-]{8,80}\/[a-zA-Z0-9._-]+\.zip$/i, {
    message: 'Invalid submission storage path. Only .zip archives under submissions/ are allowed.',
  })
  @MaxLength(300)
  storagePath!: string;

  @ApiProperty({ example: 'book-package.zip' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Matches(/\.zip$/i, { message: 'Only .zip archive files are permitted.' })
  @MaxLength(200)
  fileName!: string;

  @ApiProperty({ example: 10485760 })
  @IsInt()
  @Min(1)
  @Max(MAX_STORY_SUBMISSION_BYTES)
  fileSizeBytes!: number;

  @ApiProperty({ example: 'application/zip' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.split(';')[0].trim().toLowerCase() : value,
  )
  @IsString()
  @IsIn([...ALLOWED_ZIP_CONTENT_TYPES], {
    message: 'Invalid MIME type. Only ZIP archives are permitted.',
  })
  contentType!: string;

  @ApiProperty({ example: true })
  @IsBoolean()
  @Equals(true, {
    message:
      'You must agree to the 30-day review and editorial discretion terms before uploading.',
  })
  agreedToTerms!: boolean;
}

export const STORY_SUBMISSION_STATUSES = [
  'PENDING_REVIEW',
  'UNDER_REVIEW',
  'APPROVED',
  'REJECTED',
] as const;
export type StorySubmissionStatus = (typeof STORY_SUBMISSION_STATUSES)[number];

export class ReviewStorySubmissionDto {
  @ApiProperty({ enum: STORY_SUBMISSION_STATUSES })
  @IsString()
  @IsIn([...STORY_SUBMISSION_STATUSES])
  status!: StorySubmissionStatus;

  @ApiPropertyOptional({ example: 'Approved for audio production queue.' })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() || undefined : value,
  )
  @IsString()
  @MaxLength(1000)
  reviewNote?: string;
}
