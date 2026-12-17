import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { CreateOrderCommand, CustomerDTO, OrderId, SmabuCustomersClient, SmabuOrdersClient } from '../../../api/generated/smabu-api-client';
import { OrderCreatePage } from './order-create-page';

@Component({ template: '' })
class OrderDestinationPage {}

describe('OrderCreatePage', () => {
  it('creates an order with the selected customer and opens the returned order ID', async () => {
    const customersClient = {
      get: vi.fn().mockReturnValue(of([CustomerDTO.fromJS({ id: { value: 'customer-1' }, name: 'Testkunde' })])),
    };
    const ordersClient = {
      post: vi.fn().mockReturnValue(of(OrderId.fromJS({ value: 'new-order' }))),
    };
    TestBed.configureTestingModule({
      imports: [OrderCreatePage],
      providers: [
        provideRouter([{ path: 'orders/:orderId', component: OrderDestinationPage }]),
        { provide: SmabuCustomersClient, useValue: customersClient },
        { provide: SmabuOrdersClient, useValue: ordersClient },
      ],
    });
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(OrderCreatePage);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    await page.loadCustomers();
    fixture.detectChanges();

    page.form.setValue({ customerId: 'customer-1', name: 'Serviceauftrag', orderDate: '2026-12-17' });
    await page.save();

    expect(ordersClient.post).toHaveBeenCalledOnce();
    const command = ordersClient.post.mock.calls[0][0] as CreateOrderCommand;
    expect(command.customerId.value).toBe('customer-1');
    expect(command.name).toBe('Serviceauftrag');
    expect(command.toJSON().orderDate).toBe('2026-12-17T00:00:00.000Z');
    expect(page.created()).toBe(true);
    expect(router.url).toBe('/orders/new-order');
    fixture.destroy();
  });
});
