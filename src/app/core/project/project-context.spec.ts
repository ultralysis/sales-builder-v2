import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { throwError } from 'rxjs';
import { ApiFailure } from '../api/api-error';
import { TabappV2Client } from '../api/tabapp-v2-client';
import { FakeTabappV2Client } from '../../../testing/fake-tabapp-v2-client';
import { TERRITORY_CONFIG } from '../../../testing/sample-data';
import { ProjectContext } from './project-context';

function openAt(search: string) {
  window.history.replaceState(null, '', `/${search}`);
  const fake = new FakeTabappV2Client();
  TestBed.configureTestingModule({ providers: [{ provide: TabappV2Client, useValue: fake }] });
  return { fake };
}

describe('ProjectContext', () => {
  afterEach(() => window.history.replaceState(null, '', '/'));

  it('reports a missing link and makes no request without projectID', async () => {
    const { fake } = openAt('');
    const context = TestBed.inject(ProjectContext);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(context.projectId()).toBeNull();
    expect(context.state()).toEqual({ status: 'missingLink' });
    expect(fake.configCalls).toEqual([]);
  });

  it('loads the configuration for the projectID in the URL, keeping it exactly as given', async () => {
    const { fake } = openAt('?projectID=MHJz%2BNTM3%3D%3D&var=token');
    const context = TestBed.inject(ProjectContext);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(context.projectId()).toBe('MHJz+NTM3==');
    expect(fake.configCalls).toEqual(['MHJz+NTM3==']);
    expect(context.state()).toEqual({ status: 'ready', config: TERRITORY_CONFIG });
  });

  it('keeps unencoded equals signs in projectID', () => {
    openAt('?var=x&projectID=MHJz==::q7EX');
    expect(TestBed.inject(ProjectContext).projectId()).toBe('MHJz==::q7EX');
  });

  it('keeps a literal plus sign in projectID', async () => {
    openAt('?projectID=ab+cd');
    expect(TestBed.inject(ProjectContext).projectId()).toBe('ab+cd');
  });

  it('reports the API error when the configuration fails', async () => {
    const { fake } = openAt('?projectID=abc');
    fake.onProjectConfig = () => throwError(() => new ApiFailure({ kind: 'unauthenticated' }));
    const context = TestBed.inject(ProjectContext);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(context.state()).toEqual({ status: 'error', error: { kind: 'unauthenticated' } });
  });
});
