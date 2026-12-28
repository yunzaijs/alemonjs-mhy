import { defineConfig } from 'jsxp';
import CkHelpCard from '@src/img/views/CkHelpCard';
import MihoyoHelp from '@src/img/views/MihoyoHelp';
import { ServiceGuide } from '@src/img/views/ServiceHelp';
import React from 'react';

export default defineConfig({
  routes: {
    '/mihoyo-help': { component: <MihoyoHelp data={{ game: 'hub' }} /> },
    '/gs-help': { component: <MihoyoHelp data={{ game: 'gs' }} /> },
    '/gs-full-help': { component: <MihoyoHelp data={{ game: 'gs', full: true }} /> },
    '/sr-help': { component: <MihoyoHelp data={{ game: 'sr' }} /> },
    '/zzz-help': { component: <MihoyoHelp data={{ game: 'zzz' }} /> },
    '/account-help': { component: <MihoyoHelp data={{ game: 'mhy' }} /> },
    '/ck-help': { component: <CkHelpCard /> },
    '/pay-help': { component: <ServiceGuide kind='pay' /> }
  }
});
