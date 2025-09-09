// src/seed/seed-runner.ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { SeedService } from './seed.service';

async function run() {
    const appCtx = await NestFactory.createApplicationContext(AppModule);
    try {
        const seed = appCtx.get(SeedService);
        await seed.run();
        console.log('Seed finished');
    } catch (err) {
        console.error('Seed error', err);
        process.exitCode = 1;
    } finally {
        await appCtx.close();
    }
}

run();
