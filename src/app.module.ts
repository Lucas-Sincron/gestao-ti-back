import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BacklogModule } from './modules/ti/backlog/backlog.module';
import { ProjectModule } from './modules/projects/projects/projects.module';
import { ClientsModule } from './modules/projects/clients/clients.module';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { UsersModule } from './modules/auth/user/user.module';
import { PermissionsModule } from './modules/auth/permissions/permissions.module';
import { RolesModule } from './modules/auth/roles/roles.module';
import { AuthModule } from './modules/auth/auth/auth.module';
import { SeedModule } from './seed/seed.module';

@Module({
  imports: [
    EventEmitterModule.forRoot(),
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '.env' }),
    TypeOrmModule.forRoot({
      type: 'mysql',
      host: process.env.DB_HOST,
      port: process.env.DB_PORT ? parseInt(process.env.DB_PORT, 10) : 3306,
      username: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_DATABASE,
      autoLoadEntities: true,
      synchronize: process.env.NODE_ENV !== 'production',
      // logging: process.env.NODE_ENV !== 'production',
      entities: [__dirname + '/**/*.entity{.ts,.js}'],
    }),
    BacklogModule,
    ProjectModule,
    ClientsModule,
    UsersModule,
    PermissionsModule,
    RolesModule,
    AuthModule,
    SeedModule,],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule { }
