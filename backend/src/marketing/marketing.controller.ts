import {
  Controller, Get, Post, Patch, Delete, Body, Param, Query,
  UseGuards, UseInterceptors, UploadedFile, BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { existsSync, mkdirSync } from 'fs';
import { MarketingService } from './marketing.service';
import { JwtAuthGuard } from '../common/jwt-auth.guard';

const uploadDir = join(__dirname, '..', '..', 'uploads', 'marketing');
if (!existsSync(uploadDir)) mkdirSync(uploadDir, { recursive: true });

@Controller('marketing')
@UseGuards(JwtAuthGuard)
export class MarketingController {
  constructor(private service: MarketingService) {}

  @Post()
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: uploadDir,
        filename: (_req, file, cb) => {
          const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}${extname(file.originalname)}`;
          cb(null, unique);
        },
      }),
      limits: { fileSize: 50 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        const allowed = ['.pdf', '.png', '.jpg', '.jpeg', '.mp4', '.webm', '.mov', '.avi'];
        const ext = extname(file.originalname).toLowerCase();
        if (allowed.includes(ext)) {
          cb(null, true);
        } else {
          cb(new Error('Apenas PDF, PNG, JPEG, MP4, WebM, MOV e AVI são permitidos'), false);
        }
      },
    }),
  )
  async create(
    @Body() body: any,
    @UploadedFile() file?: any,
  ) {
    if (!body.name) throw new BadRequestException('Nome é obrigatório');
    const dto: any = { name: body.name };
    if (body.description) dto.description = body.description;
    if (body.link) dto.link = body.link;
    if (file) dto.fileUrl = `/uploads/marketing/${file.filename}`;
    return this.service.create(dto);
  }

  @Get()
  findAll(@Query('search') search?: string) {
    return this.service.findAll(search);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: any) {
    const dto: any = {};
    if (body.name !== undefined) dto.name = body.name;
    if (body.description !== undefined) dto.description = body.description;
    if (body.link !== undefined) dto.link = body.link;
    return this.service.update(+id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(+id);
  }
}
