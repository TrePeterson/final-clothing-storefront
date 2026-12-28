# Final Clothing storefront

Final Fashion is the four-piece Dragon Ball fan collection. The black, royal blue, orange, white and gold from the Potara Fusion Ledger carry through the storefront and checkout. Final Clothing is backed by the [Spring Boot capstone API](https://github.com/TrePeterson/final-clothing-api). Shoppers can browse clothing, filter by category, color and price, inspect an item, create an account and place an order.

## Run locally

1. Start the API with the clothing store database. The standard API address is `http://localhost:8080`.
2. Open this folder in IntelliJ and use **Open in Browser** on `index.html`. Alternatively, run `python -m http.server 5500` in this folder and open `http://localhost:5500`.
3. If the local API uses another port, add `?apiPort=18080` to the storefront URL, substituting your port as needed.

## Try the shopping flow

1. Choose **Shop the drop** for the four anime pieces, or **Shop all clothing** to filter the full catalog by category, color or price.
2. Select a product photo for details. Choose **Add to bag** and sign in or create an account.
3. Open **Bag**, change the quantity, then use the shipping-address link to save an address in your profile.
4. Return to **Bag** and choose **Place order**. The receipt shows what you bought, the quantity, and the total. Use **Copy number** to copy the order number.
5. For a demo, note the tee’s stock before buying one. After checkout, return to the collection and compare its updated count with the same product’s `stock` in Insomnia (`GET /products`).

The API handles inventory, prices, user-specific bags and order creation. The client stores the session token in the current browser tab.

![Final Clothing collection](docs/storefront.jpg)

![Shopping bag with shipping address and order total](docs/checkout.jpg)

![Final Flash Graphic Tee receipt with quantity and total](docs/receipt.jpg)
