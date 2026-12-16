import {test,expect} from '@playwright/test';
for(const method of ['GET','HEAD']) test(`/go/ dev redirect preserves destination (${method})`,async({request})=>{
 for(const path of ['/go/oumar','/go/oumar?nolog','/go/AJAX?nolog=0','/go/bad_person?nolog','/go/oumar/smith-dalton','/go/OUMAR/SMITH-Dalton?nolog=0','/go/oumar/bad_slug?nolog','/go/bad_person/smith']){
  const response=await request.fetch(path,{method,maxRedirects:0});
  expect(response.status()).toBe(302);expect(response.headers().location).toBe('/lesson/?from=email');
  expect(response.headers()['cache-control']).toBe('no-store');expect(response.headers()['referrer-policy']).toBe('no-referrer');
 }
});
