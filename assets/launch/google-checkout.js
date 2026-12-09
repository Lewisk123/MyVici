(() => {
  'use strict';
  const endpoint = "https://7nrbmy-7x.myshopify.com/api/2026-10/graphql.json";
  const token = "4a085f885ae44195115658a23ccaa265";
  const message = document.getElementById('checkout-message');
  const fallback = document.getElementById('checkout-fallback');
  const rawId = new URLSearchParams(location.search).get('id') || '';
  const match = /^(?:shopify_[a-z]{2}_\d+_)?(\d+)$/i.exec(rawId);
  function fail() {
    message.textContent = 'We could not open checkout for this item. Please choose your product from the shop.';
    fallback.hidden = false;
  }
  if (!match) { fail(); return; }
  const merchandiseId = 'gid://shopify/ProductVariant/' + match[1];
  const query = 'mutation GoogleCheckout($input: CartInput!) { cartCreate(input: $input) { cart { checkoutUrl totalQuantity lines(first: 2) { nodes { quantity merchandise { ... on ProductVariant { id } } } } } userErrors { message } } }';
  async function openCheckout() {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {'Content-Type': 'application/json', 'X-Shopify-Storefront-Access-Token': token},
      body: JSON.stringify({query, variables: {input: {buyerIdentity: {countryCode: 'GB'}, lines: [{merchandiseId, quantity: 1}]}}}),
      signal: AbortSignal.timeout(20000)
    });
    if (!response.ok) throw new Error('Checkout unavailable');
    const result = await response.json();
    const created = result.data?.cartCreate;
    const cart = created?.cart;
    const lines = cart?.lines?.nodes;
    if (result.errors?.length || created?.userErrors?.length || !cart || cart.totalQuantity !== 1 || lines?.length !== 1 || lines[0].quantity !== 1 || lines[0].merchandise?.id !== merchandiseId) throw new Error('Item unavailable');
    const destination = new URL(cart.checkoutUrl);
    if (destination.protocol !== 'https:' || !['www.myvici.com', 'myvici.com', '7nrbmy-7x.myshopify.com'].includes(destination.hostname) || !/^\/(?:cart\/c\/|checkouts\/)/.test(destination.pathname) || destination.username || destination.password) throw new Error('Invalid checkout');
    // Match the existing storefront's secure checkout routing.
    destination.hostname = '7nrbmy-7x.myshopify.com';
    destination.searchParams.set('_fd', '0');
    destination.searchParams.delete('_gl');
    destination.searchParams.delete('_ga');
    location.replace(destination.href);
  }
  openCheckout().catch(fail);
})();
