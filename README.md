# Final Clothing storefront

Final Clothing is a streetwear shop backed by the [Spring Boot capstone API](https://github.com/TrePeterson/final-clothing-api). Shoppers can browse clothing, filter by category, color and price, inspect an item, create an account and place an order.

## Run locally

1. Start the API with the clothing store database. The standard API address is `http://localhost:8080`.
2. Open this folder in IntelliJ and use **Open in Browser** on `index.html`. Alternatively, run `python -m http.server 5500` in this folder and open `http://localhost:5500`.
3. If the local API uses another port, add `?apiPort=18080` to the storefront URL, substituting your port as needed.

## Try the shopping flow

1. Open **Shop the collection**, choose a category and a color, then select **Apply filters**.
2. Select a product photo for details. Choose **Add to bag** and sign in or create an account.
3. Open **Bag**, change the quantity, then use the shipping-address link to save an address in your profile.
4. Return to **Bag** and choose **Place order**. The confirmation shows the order number and total. The bag is empty on the next visit.

The API handles inventory, prices, user-specific bags and order creation. The client stores the session token in the current browser tab.

![Final Clothing collection](docs/storefront.jpg)

![Shopping bag with shipping address and order total](docs/checkout.jpg)
