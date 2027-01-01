import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';
import {
  GetOrderReferencesResponse,
  OrderDTO,
  SmabuOrdersClient,
  UpdateOrderCommand,
  UpdateReferencesToOrderCommand,
} from '../../../api/generated/smabu-api-client';
import { OrderEditorForm } from './order-editor-form';

describe('OrderEditorForm', () => {
  it('saves the order update using the API command contract', async () => {
    const client = createClient();
    TestBed.configureTestingModule({
      imports: [OrderEditorForm],
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => 'order-1' } } } },
        { provide: Router, useValue: { navigate: vi.fn().mockResolvedValue(true) } },
        { provide: SmabuOrdersClient, useValue: client },
      ],
    });
    const fixture = TestBed.createComponent(OrderEditorForm);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    await page.loadOrder();
    fixture.detectChanges();
    expect(page.loaded(), page.error() ?? 'Der Auftrag sollte geladen sein.').toBe(true);

    page.form.controls.name.setValue('Geänderter Auftrag');
    page.form.controls.orderDate.setValue('2026-12-17');
    page.form.controls.deadline.setValue('2026-12-21T15:45');
    await page.saveOrder();

    expect(client.putByOrderId).toHaveBeenCalledOnce();
    const [orderId, command] = client.putByOrderId.mock.calls[0] as [string, UpdateOrderCommand];
    expect(orderId).toBe('order-1');
    expect(command.orderId.value).toBe('order-1');
    expect(command.name).toBe('Geänderter Auftrag');
    expect(command.description).toBe('Vorhandene Beschreibung');
    expect(command.toJSON().orderDate).toBe('2026-12-17');
    expect(command.bunchKey).toBe('Bündel-1');
    expect(command.deadline).toEqual(new Date('2026-12-21T15:45'));
    expect(page.form.pristine).toBe(true);
    fixture.destroy();
  });

  it('submits the selected offer and invoice IDs as an atomic references update', async () => {
    const client = createClient();
    TestBed.configureTestingModule({
      imports: [OrderEditorForm],
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => 'order-1' } } } },
        { provide: Router, useValue: { navigate: vi.fn().mockResolvedValue(true) } },
        { provide: SmabuOrdersClient, useValue: client },
      ],
    });
    const fixture = TestBed.createComponent(OrderEditorForm);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    await page.loadOrder();
    fixture.detectChanges();
    expect(page.loaded(), page.error() ?? 'Der Auftrag sollte geladen sein.').toBe(true);

    page.startReferenceEditing();
    page.setOfferSelected('offer-1', true);
    page.setOfferSelected('offer-2', false);
    page.setInvoiceSelected('invoice-1', false);
    page.form.controls.name.setValue('Noch nicht gespeichert');
    page.form.markAsDirty();
    await page.saveReferences();

    expect(client.putByOrderIdReferences).toHaveBeenCalledOnce();
    const [orderId, command] = client.putByOrderIdReferences.mock.calls[0] as [string, UpdateReferencesToOrderCommand];
    expect(orderId).toBe('order-1');
    expect(command.orderId.value).toBe('order-1');
    expect(command.references.offerIds.map((id) => id.value)).toEqual(['offer-1']);
    expect(command.references.invoiceIds).toEqual([]);
    expect(page.editingReferences()).toBe(false);
    expect(page.form.dirty).toBe(true);
    expect(page.selectedAmount(page.references()!.offers)).toBe(125);
    fixture.destroy();
  });
});

function createClient() {
  return {
    getByOrderId: vi.fn().mockReturnValue(of(OrderDTO.fromJS({
      id: { value: 'order-1' }, number: { value: '42' }, customer: { name: 'Testkunde' },
      name: 'Auftrag', description: 'Vorhandene Beschreibung', orderDate: '2026-12-16',
      bunchKey: 'Bündel-1', deadline: null,
    }))),
    getByOrderIdReferences: vi.fn().mockReturnValue(of(GetOrderReferencesResponse.fromJS({
      offers: [
        { id: { value: 'offer-1' }, name: 'Angebot 1', isSelected: false, date: '2026-12-01', amount: 125 },
        { id: { value: 'offer-2' }, name: 'Angebot 2', isSelected: true, date: '2026-12-02', amount: 80 },
      ],
      invoices: [{ id: { value: 'invoice-1' }, name: 'Rechnung 1', isSelected: true, date: '2026-12-03', amount: 50 }],
    }))),
    putByOrderId: vi.fn().mockReturnValue(of(undefined)),
    putByOrderIdReferences: vi.fn().mockReturnValue(of(undefined)),
    deleteByOrderId: vi.fn().mockReturnValue(of(undefined)),
  };
}
