import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
  S3ServiceException,
} from '@aws-sdk/client-s3';
import { readFileSync, existsSync } from 'fs';
import { StorageService } from './storage.service';

@Injectable()
export class S3StorageService implements StorageService, OnModuleInit {
  private client: S3Client;
  private bucket: string;

  constructor(private readonly config: ConfigService) {}

  onModuleInit(): void {
    this.loadCredentialsFromFile();
    this.bucket = this.config.get<string>('S3_BUCKET_DOCUMENTS') ?? 'documents';
    const endpoint = this.config.get<string>('S3_ENDPOINT') ?? 'http://localhost:3900';
    const region = this.config.get<string>('S3_REGION') ?? 'garage';
    const accessKeyId = process.env.S3_ACCESS_KEY ?? '';
    const secretAccessKey = process.env.S3_SECRET_KEY ?? '';

    this.client = new S3Client({
      endpoint,
      region,
      credentials: { accessKeyId, secretAccessKey },
      forcePathStyle: true,
    });
  }

  private loadCredentialsFromFile(): void {
    const credsPath = '/garage-creds/garage.env';
    if (!existsSync(credsPath)) {
      return;
    }
    const content = readFileSync(credsPath, 'utf8');
    for (const line of content.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) {
        continue;
      }
      const [key, ...rest] = trimmed.split('=');
      if (key && rest.length > 0) {
        process.env[key] = rest.join('=');
      }
    }
  }

  async put(key: string, body: Buffer, contentType: string): Promise<void> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
      }),
    );
  }

  async get(key: string): Promise<Buffer> {
    const response = await this.client.send(
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: key,
      }),
    );
    if (!response.Body) {
      throw new Error(`Object ${key} has no body`);
    }
    const stream = response.Body as AsyncIterable<unknown>;
    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
      if (Buffer.isBuffer(chunk)) {
        chunks.push(chunk);
      } else if (chunk && typeof chunk === 'object' && 'buffer' in chunk) {
        const view = chunk as { buffer: ArrayBuffer; byteOffset: number; byteLength: number };
        chunks.push(Buffer.from(view.buffer, view.byteOffset, view.byteLength));
      } else if (typeof chunk === 'string') {
        chunks.push(Buffer.from(chunk, 'utf8'));
      }
    }
    return Buffer.concat(chunks);
  }

  async delete(key: string): Promise<void> {
    await this.client.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: key,
      }),
    );
  }

  async exists(key: string): Promise<boolean> {
    try {
      await this.client.send(
        new HeadObjectCommand({
          Bucket: this.bucket,
          Key: key,
        }),
      );
      return true;
    } catch (err) {
      if (err instanceof S3ServiceException && err.$metadata.httpStatusCode === 404) {
        return false;
      }
      throw err;
    }
  }
}
